// Netlify Function: resend-webhook  (Resend -> UniSjak)
// Modtager statusbegivenheder for udgående mail (sendt/leveret/åbnet/bounced/klage) og indgående svar (email.received).
// Sikkerhed: hver forespørgsel verificeres med Resends (Svix-)signatur. Databasen skrives med service-nøglen (kun her).
// Miljøvariabler i Netlify: RESEND_API_KEY, RESEND_WEBHOOK_SECRET (whsec_…), SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// Webhook-adresse i Resend:  https://unisjak.dk/.netlify/functions/resend-webhook
// Events: email.sent, email.delivered, email.bounced, email.complained, email.opened, email.received

import { notifySuper } from './_lib/notify-super.mjs';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { draftReply } from './_lib/ai-draft.mjs';
import { stripReply, isAutoReply, authOk, processQueue } from './_lib/conv.mjs';
import { randomUUID } from 'node:crypto';
import { tachoParse, tachoDays } from './_lib/tacho.mjs';
import { ingestTour } from './_lib/tour-mail.mjs';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const STATUS = { 'email.sent': 'sent', 'email.delivered': 'delivered', 'email.opened': 'opened', 'email.bounced': 'bounced', 'email.complained': 'complained' };
const STOP = /^\s*(afmeld|afmelding|stop|unsubscribe|frameld)\b/i;

// Fartskriverfiler på mail: fart-<firmaets token>@svar.unisjak.dk → .DDD-vedhæftninger læses og bliver til dage (tacho_days)
export async function ingestTacho(env, { token, m, d, get, base, S, f = fetch }) {
  const co = (await get(`companies?tacho_token=eq.${encodeURIComponent(token)}&select=id`))[0];
  if (!co) return { status: 'ignored', reason: 'ukendt fartskriver-adresse' };
  const cards = await get(`tacho_cards?company_id=eq.${co.id}&select=card_no,user_id`);
  const list = (Array.isArray(m.attachments) ? m.attachments : (Array.isArray(d.attachments) ? d.attachments : [])).slice(0, 30);
  let days = 0, files = 0; const bad = [];
  for (const a of list) {
    const nm = String(a.filename || '');
    if (!/\.(ddd|c1b|esm|tgd)$/i.test(nm) || Number(a.size || 0) > 4 * 1024 * 1024) continue;
    try {
      const ai = await f(`https://api.resend.com/emails/receiving/${encodeURIComponent(d.email_id)}/attachments/${encodeURIComponent(a.id)}`, { headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY } });
      const info = ai.ok ? await ai.json() : null; const url = info && (info.download_url || info.url);
      if (!url || !/^https:\/\//i.test(url)) { bad.push(nm); continue; }
      const fr = await f(url); if (!fr.ok) { bad.push(nm); continue; }
      const buf = await fr.arrayBuffer(); if (buf.byteLength > 4 * 1024 * 1024) { bad.push(nm); continue; }
      const p = tachoParse(buf); if (!p.card_no) { bad.push(nm); continue; }
      const uid = (cards.find(c => c.card_no === p.card_no) || {}).user_id || null;
      const rows = tachoDays(p).map(x => Object.assign({ company_id: co.id, card_no: p.card_no, user_id: uid, imported_by: null }, x));
      for (let i = 0; i < rows.length; i += 200) {
        const put = part => f(`${base}/rest/v1/tacho_days?on_conflict=company_id,card_no,work_date`, { method: 'POST', headers: { ...S, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(part) });
        let part = rows.slice(i, i + 200), r = await put(part);
        if (!r.ok && r.status === 400) { part = part.map(x => { const y = { ...x }; delete y.countries; return y; }); r = await put(part); }   // før databasen har kolonnen "countries"
        if (!r.ok) throw new Error('gem ' + r.status);
      }
      days += rows.length; files++;
    } catch (e) { bad.push(nm); }
  }
  return { status: files ? 'ok' : 'ignored', files, days, bad };
}

export function verifySvix(secret, headers, body, now = Date.now()) {
  const id = headers.get('svix-id'), ts = headers.get('svix-timestamp'), sig = headers.get('svix-signature');
  if (!id || !ts || !sig || !secret) return false;
  const t = Number(ts);
  if (!Number.isFinite(t) || Math.abs(now / 1000 - t) > 300) return false;                 // højst 5 minutter gammel
  let key;
  try { key = Buffer.from(String(secret).replace(/^whsec_/, ''), 'base64'); } catch { return false; }
  if (!key.length) return false;
  const expected = createHmac('sha256', key).update(`${id}.${ts}.${body}`).digest();
  for (const part of String(sig).split(' ')) {
    const [v, s] = part.split(',');
    if (v !== 'v1' || !s) continue;
    let got; try { got = Buffer.from(s, 'base64'); } catch { continue; }
    if (got.length === expected.length && timingSafeEqual(got, expected)) return true;
  }
  return false;
}

const stripHtml = h => String(h || '').replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, '')
  .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/\n{3,}/g, '\n\n').trim();
const bare = s => { const m = String(s || '').match(/<([^>]+)>/); return (m ? m[1] : String(s || '')).trim().toLowerCase(); };
const toUuid = h => h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
const OKTYPE = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf', 'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
const safeName = n => String(n || 'bilag').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '').slice(0, 80) || 'bilag';

// Indgående svar til en samtale (adresse k-<tråd>@svar…): brødtekst renses, bilag lægges i lageret, og RPC'en afgør (deltager/karantæne).
export async function ingestConv(env, { conv, m, d, from, rpc, get, base, S }, f = fetch) {
  const th = (await get(`conv_threads?id=eq.${encodeURIComponent(conv)}&select=id,company_id,channel`))[0];
  if (!th) return { status: 'ignored', reason: 'ukendt samtale' };
  const subject = String(m.subject || d.subject || '');
  if (isAutoReply({ subject, from, headers: m.headers })) return { status: 'ignored', reason: 'autosvar' };
  const name = (String(m.from || d.from || '').match(/^\s*"?([^"<]+?)"?\s*</) || [])[1] || null;
  let body = stripReply(String(m.text || stripHtml(m.html) || ''));
  const atts = [], skipped = [];
  const list = (Array.isArray(m.attachments) ? m.attachments : (Array.isArray(d.attachments) ? d.attachments : [])).slice(0, 12);
  for (const a of list) {
    try {
      if (atts.length >= 5) { skipped.push(a.filename); continue; }
      const ct = String(a.content_type || '').split(';')[0].trim().toLowerCase();
      if (String(a.content_disposition || '').toLowerCase() === 'inline' || a.content_id) continue;          // signaturbilleder o.l.
      if (ct.startsWith('image/') && Number(a.size || 0) > 0 && Number(a.size) < 8000) continue;           // små logoer
      if (!OKTYPE.has(ct) || Number(a.size || 0) > 10 * 1024 * 1024) { skipped.push(a.filename); continue; }
      const ai = await f(`https://api.resend.com/emails/receiving/${encodeURIComponent(d.email_id)}/attachments/${encodeURIComponent(a.id)}`, { headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY } });
      const info = ai.ok ? await ai.json() : null; const url = info && (info.download_url || info.url);
      if (!url || !/^https:\/\//i.test(url)) { skipped.push(a.filename); continue; }
      const fr = await f(url); if (!fr.ok) { skipped.push(a.filename); continue; }
      const buf = Buffer.from(await fr.arrayBuffer()); if (buf.length > 10 * 1024 * 1024) { skipped.push(a.filename); continue; }
      const path = `${th.company_id}/${th.id}/${randomUUID()}-${safeName(a.filename)}`;
      const up = await f(`${base}/storage/v1/object/conv-files/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'POST', headers: { ...S, 'Content-Type': ct }, body: buf });
      if (!up.ok) { skipped.push(a.filename); continue; }
      atts.push({ path, name: String(a.filename || 'bilag').slice(0, 200), size: buf.length, type: ct });
    } catch { skipped.push(a && a.filename); }
  }
  if (skipped.length) body = (body + '\n\n[' + skipped.length + (skipped.length === 1 ? ' vedhæftet fil kunne ikke medtages: ' : ' vedhæftede filer kunne ikke medtages: ') + skipped.filter(Boolean).join(', ') + ']').trim();
  if (!body && !atts.length) return { status: 'ignored', reason: 'tom mail' };
  const res = await rpc('conv_ingest_mail', { p_thread: th.id, p_from: from, p_name: name, p_subject: subject, p_body: body, p_attach: atts,
    p_resend: String(d.email_id), p_message_id: m.message_id || d.message_id || null, p_auth_ok: authOk(m.headers) });
  try { await processQueue(env, { fetch: f }); } catch (e) { console.error('conv queue', e && e.message); }
  return res;
}
const hdr = (h, k) => { if (!h) return null; if (Array.isArray(h)) { const x = h.find(e => String(e.name || '').toLowerCase() === k); return x ? x.value : null; } const key = Object.keys(h).find(x => x.toLowerCase() === k); return key ? h[key] : null; };

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = process.env;
  if (!env.RESEND_WEBHOOK_SECRET || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.RESEND_API_KEY) return json({ error: 'not configured' }, 500);
  const raw = await req.text();
  if (raw.length > 1_000_000) return json({ error: 'size' }, 413);
  if (!verifySvix(env.RESEND_WEBHOOK_SECRET, req.headers, raw)) return json({ error: 'signature' }, 401);

  let ev; try { ev = JSON.parse(raw); } catch { return json({ error: 'json' }, 400); }
  const type = String(ev?.type || ''), d = ev?.data || {};
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const S = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  const rpc = async (fn, args) => { const r = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', headers: S, body: JSON.stringify(args) }); const t = await r.text(); if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + t.slice(0, 200)); try { return t ? JSON.parse(t) : null; } catch { return null; } };
  const get = async path => { const r = await fetch(`${base}/rest/v1/${path}`, { headers: S }); if (!r.ok) throw new Error('GET ' + r.status); return r.json(); };

  try {
    if (STATUS[type] && d.email_id) {
      await rpc('mail_apply_status', { p_resend_id: String(d.email_id), p_status: STATUS[type], p_at: ev.created_at || d.created_at || new Date().toISOString() });
    } else if (type === 'email.received' && d.email_id) {
      // Webhook'en indeholder kun metadata – selve teksten hentes hos Resend
      const r = await fetch('https://api.resend.com/emails/receiving/' + encodeURIComponent(d.email_id), { headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY } });
      if (!r.ok) throw new Error('hent mail ' + r.status);
      const m = await r.json();
      const from = bare(m.from || d.from);
      const tos = (Array.isArray(m.to) ? m.to : (Array.isArray(d.to) ? d.to : [])).map(bare);
      let conv = null;
      for (const a of [...tos, ...(Array.isArray(d.received_for) ? d.received_for.map(bare) : [])]) { const k = a.match(/^k-([0-9a-f]{32})@/); if (k) { conv = toUuid(k[1]); break; } }
      let thread = null;
      for (const a of [...tos, ...(Array.isArray(d.received_for) ? d.received_for.map(bare) : [])]) { const t = a.match(/^t-([0-9a-f]{32})@/); if (t) { thread = toUuid(t[1]); break; } }
      const text = String(m.text || stripHtml(m.html) || '').slice(0, 100000);
      const atts = (Array.isArray(m.attachments) ? m.attachments : (Array.isArray(d.attachments) ? d.attachments : []))
        .slice(0, 20).map(a => ({ id: a.id, filename: String(a.filename || '').slice(0, 200), content_type: a.content_type, size: a.size || null }));
      let fart = null;
      for (const a of [...tos, ...(Array.isArray(d.received_for) ? d.received_for.map(bare) : [])]) { const t = a.match(/^fart-([0-9a-f]{32})@/); if (t) { fart = toUuid(t[1]); break; } }
      let tur = null;
      for (const a of [...tos, ...(Array.isArray(d.received_for) ? d.received_for.map(bare) : [])]) { const t = a.match(/^tur-([0-9a-f]{32})@/); if (t) { tur = toUuid(t[1]); break; } }
      if (tur) {
        const rr = await ingestTour(env, { token: tur, m, d, get, base, S });
        console.log('tour-mail', rr && rr.status, rr && (rr.tours || rr.reason || ''));
      } else if (fart) {
        const rr = await ingestTacho(env, { token: fart, m, d, get, base, S });
        console.log('tacho-mail', rr && rr.status, rr && (rr.days || rr.reason || ''));
      } else if (conv) {
        const rr = await ingestConv(env, { conv, m, d, from, rpc, get, base, S });
        console.log('conv-mail', rr && rr.status, rr && rr.reason || '');
      } else {
      const msgId = await rpc('mail_ingest_in', {
        p_resend_id: String(d.email_id), p_message_id: m.message_id || d.message_id || null,
        p_in_reply_to: hdr(m.headers, 'in-reply-to') || null, p_thread: thread,
        p_from: from, p_to: tos, p_subject: String(m.subject || d.subject || ''), p_text: text, p_attachments: atts
      });
      await notifySuper(env, { title: (STOP.test(text) ? 'Afmelding fra ' : 'Svar fra ') + from, body: String(m.subject || d.subject || '') + (text ? ' – ' + text.replace(/\s+/g, ' ').slice(0, 110) : ''), tag: 'mail-' + String(d.email_id) });
      if (STOP.test(text)) {   // modtageren beder om at blive fjernet
        await fetch(`${base}/rest/v1/mail_suppressions?on_conflict=email`, { method: 'POST', headers: { ...S, Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ email: from, reason: 'afmeldt' }) });
      } else if (env.ANTHROPIC_API_KEY && msgId) {
        // AI-udkast til godkendelseskøen – må aldrig få selve webhook'en til at fejle
        try {
          const [mm] = await get(`mail_messages?id=eq.${encodeURIComponent(msgId)}&select=thread_id`);
          const [th] = mm ? await get(`mail_threads?id=eq.${encodeURIComponent(mm.thread_id)}&select=id,account_id,contact_email,subject`) : [];
          if (th && th.account_id) {                                              // kun for kendte kunder
            const today = new Date().toISOString().slice(0, 10) + 'T00:00:00Z';
            const cnt = await fetch(`${base}/rest/v1/agent_logs?agent=eq.support&event=eq.udkast_oprettet&created_at=gte.${today}&select=id`, { headers: { ...S, Prefer: 'count=exact', Range: '0-0' } });
            const used = Number((cnt.headers.get('content-range') || '').split('/')[1]) || 0;
            if (used < (Number(env.AI_MAX_DRAFTS_PER_DAY) || 100)) {
              const [acc] = await get(`crm_accounts?id=eq.${encodeURIComponent(th.account_id)}&select=name`);
              const [ct] = await get(`crm_contacts?account_id=eq.${encodeURIComponent(th.account_id)}&email=eq.${encodeURIComponent(th.contact_email || from)}&select=name`);
              const hist = (await get(`mail_messages?thread_id=eq.${encodeURIComponent(th.id)}&select=direction,body_text&order=created_at.desc&limit=6`)).reverse();
              const body = await draftReply(env, { subject: th.subject, company: acc && acc.name, contact: ct && ct.name, history: hist });
              if (body) await rpc('agent_queue_add', { p_agent: 'support', p_account: th.account_id, p_thread: th.id, p_to: th.contact_email || from,
                p_subject: /^re:/i.test(th.subject || '') ? th.subject : 'Re: ' + (th.subject || ''), p_body: body, p_reason: 'AI-udkast til svar på ' + from, p_dedupe: 'reply:' + msgId });
            }
          }
        } catch (e) { console.error('AI-udkast', e && e.message); }
      }
      }
    }
    // Revisionsspor (samme hændelse logges kun én gang)
    const svixId = req.headers.get('svix-id');
    await fetch(`${base}/rest/v1/mail_events?on_conflict=svix_id`, {
      method: 'POST', headers: { ...S, Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ svix_id: svixId, type: type.slice(0, 80), resend_id: d.email_id ? String(d.email_id) : null, payload: { to: d.to || null, subject: d.subject || null, from: d.from || null } })
    });
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'failed' }, 500);          // Resend prøver igen
  }
};
