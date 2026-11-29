// Fælles kode til Beskedcentralen: mail-bro (udgående + indgående) og afsendelseskø (push + mail).
// Kaldes fra conv-dispatch (efter en besked), conv-sweep (hvert minut) og resend-webhook (indgående svar).
import { sendPush } from './webpush.mjs';
import { serviceRpc, esc, FROM_SYSTEM } from './crm-auth.mjs';

export const SITE = 'https://unisjak.dk';
const clean = (s, n) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, n);

/* ---------- indgående mail: fjern citeret historik og signatur ---------- */
const QUOTE_HDR = [
  /^on\b.{3,300}\bwrote:\s*$/i,                                   // Gmail/Apple (engelsk)
  /^den\b.{3,300}\bskrev\b.{0,300}:\s*$/i,                        // dansk
  /^-{2,}\s*(original message|oprindelig meddelelse|oprindelig besked|forwarded message|videresendt)/i,
  /^_{8,}\s*$/,
  /^-{8,}\s*$/
];
const SENT_FROM = /^(sendt fra min |sent from my |hent outlook til |get outlook for )/i;
export function stripReply(raw) {
  const text = String(raw ?? '').replace(/\r\n/g, '\n').replace(/ /g, ' ');
  const L = text.split('\n'), out = [];
  for (let i = 0; i < L.length; i++) {
    const line = L[i], t = line.trim();
    if (/^>/.test(t)) break;                                                              // citatlinjer
    if (/^-- ?$/.test(line)) break;                                                       // signaturstreg
    const two = t + ' ' + (L[i + 1] || '').trim();                                        // Gmail bryder ofte "On … wrote:" over to linjer
    if (QUOTE_HDR.some(re => re.test(t) || re.test(two.trim()))) break;
    if (/^(fra|from):\s*\S/i.test(t) && L.slice(i + 1, i + 6).some(x => /^(sendt|sent|dato|date):/i.test(x.trim()))) break;   // Outlook-blok
    if (SENT_FROM.test(t)) break;
    out.push(line);
  }
  let s = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!s) s = text.trim().slice(0, 3000);                                                 // aldrig en tom besked
  return s.slice(0, 20000);
}

/* ---------- autosvar / løkker ---------- */
export function isAutoReply({ subject, from, headers }) {
  const h = k => { const v = headers ? (Array.isArray(headers) ? (headers.find(e => String(e.name || '').toLowerCase() === k) || {}).value : headers[Object.keys(headers).find(x => x.toLowerCase() === k)]) : null; return v == null ? '' : String(v); };
  const as = h('auto-submitted').toLowerCase();
  if (as && as !== 'no') return true;
  if (h('x-autoreply') || h('x-autorespond') || h('x-auto-response-suppress')) return true;
  if (/^(bulk|junk|auto_reply|list)$/i.test(h('precedence').trim())) return true;
  if (/^(automatic reply|automatisk svar|autosvar|auto:|out of office|fraværende|undeliverable|delivery status|returned mail|mail delivery)/i.test(String(subject || '').trim())) return true;
  const f = String(from || '').toLowerCase();
  if (/(mailer-daemon|postmaster)@/.test(f)) return true;
  if (/^(noreply|no-reply|donotreply)@unisjak\.dk$/.test(f) || /^k-[0-9a-f]{32}@/.test(f)) return true;   // vores egen post
  return false;
}
// Hvis mailen bærer en Authentication-Results-linje, skal DKIM eller SPF være bestået og DMARC ikke fejle.
export function authOk(headers) {
  const get = k => { if (!headers) return ''; if (Array.isArray(headers)) { const x = headers.find(e => String(e.name || '').toLowerCase() === k); return x ? String(x.value) : ''; } const key = Object.keys(headers).find(x => x.toLowerCase() === k); return key ? String(headers[key]) : ''; };
  const ar = get('authentication-results');
  if (!ar) return true;                                   // intet at kontrollere på – deltager-tjekket og den hemmelige tråd-adresse er værnet
  if (/dmarc=fail/i.test(ar)) return false;
  return /dkim=pass/i.test(ar) || /spf=pass/i.test(ar);
}

/* ---------- udgående mail ---------- */
const dk = d => { try { return new Date(d).toLocaleString('da-DK', { timeZone: 'Europe/Copenhagen', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
export const replyAddr = (env, threadId, company) => {
  const dom = (env.REPLY_DOMAIN || 'svar.unisjak.dk').trim();
  const nm = String(company || 'UniSjak').replace(/["<>\r\n]/g, '').trim().slice(0, 60) || 'UniSjak';
  return `${nm} <k-${String(threadId).replace(/-/g, '')}@${dom}>`;
};
const kindLine = m => m.kind === 'beslutning' ? 'Beslutning' : m.kind === 'aftale' ? 'Aftale' : m.kind === 'hurtigsvar' ? 'Svar' : '';

export function buildMail(env, { row, msgs, files }) {
  const company = row.company || 'UniSjak', thread = row.thread_id;
  const link = row.user_id ? `${SITE}/?t=${thread}` : null;
  const head = (row.project ? `Projekt: ${row.project}\n` : '') + `Samtale: ${row.subject}`;
  const text = head + '\n\n' + msgs.map(m => `${m.sender} · ${dk(m.created_at)}${kindLine(m) ? ' · ' + kindLine(m) : ''}\n${m.body || ''}` +
      ((m.attachments || []).length ? '\nBilag: ' + m.attachments.map(a => a.name).join(', ') : '')).join('\n\n— — —\n\n') +
    `\n\n--\nSvar blot på denne mail – dit svar lægges ind i samtalen hos ${company}.` + (link ? `\nÅbn i UniSjak: ${link}` : '');
  const blocks = msgs.map(m => `<div style="margin:0 0 16px;padding:12px 14px;background:#f5f5f4;border-radius:10px"><div style="font-size:12px;color:#78716c;margin-bottom:6px"><b style="color:#1c1917">${esc(m.sender)}</b> · ${esc(dk(m.created_at))}${kindLine(m) ? ' · <b>' + esc(kindLine(m)) + '</b>' : ''}</div>` +
    `<div style="white-space:pre-wrap;font-size:15px;line-height:1.5;color:#1c1917">${esc(m.body || '')}</div>` +
    ((m.attachments || []).length ? `<div style="margin-top:8px;font-size:12px;color:#57534e">Bilag: ${esc(m.attachments.map(a => a.name).join(', '))}</div>` : '') + `</div>`).join('');
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;color:#1c1917">` +
    `<div style="font-size:12px;color:#78716c;margin-bottom:4px">${row.project ? esc('Projekt: ' + row.project) + '<br>' : ''}Samtale</div>` +
    `<h2 style="margin:0 0 14px;font-size:18px">${esc(row.subject)}</h2>${blocks}` +
    (link ? `<p style="margin:18px 0"><a href="${esc(link)}" style="background:#ea580c;color:#fff;text-decoration:none;font-weight:bold;padding:13px 20px;border-radius:10px;display:inline-block">Åbn i UniSjak</a></p>` : '') +
    `<p style="font-size:12px;color:#78716c;margin-top:18px">Svar blot på denne mail – dit svar lægges ind i samtalen hos ${esc(company)}.</p></div>`;
  const last = msgs[msgs.length - 1] || {};
  const fromName = String(last.sender || company).replace(/["<>\r\n]/g, '').trim().slice(0, 60);
  const from = `${fromName} via UniSjak <${(FROM_SYSTEM.match(/<([^>]+)>/) || [])[1] || 'noreply@unisjak.dk'}>`;
  const body = { from, to: [row.email], subject: row.subject, text, html, reply_to: replyAddr(env, thread, company),
    headers: { 'References': `<conv-${thread}@svar.unisjak.dk>`, 'X-Entity-Ref-ID': String(thread) } };
  if (files && files.length) body.attachments = files;
  return body;
}

/* ---------- afsendelseskø ---------- */
export async function processQueue(env, deps = {}) {
  const f = deps.fetch || fetch, send = deps.send || sendPush;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return { error: 'not configured' };
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const S = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY };
  const rpc = deps.rpc || serviceRpc(env);
  const out = { claimed: 0, push: 0, mail: 0, failed: 0 };
  const cl = await rpc('conv_claim', { p_limit: 60 });
  if (!cl.ok || !Array.isArray(cl.data) || !cl.data.length) return out;
  out.claimed = cl.data.length;
  const det = await rpc('conv_queue_detail', { p_ids: cl.data.map(r => r.id) });
  const rows = det.ok && Array.isArray(det.data) ? det.data : [];
  const done = async (id, err) => { await rpc('conv_done', { p_id: id, p_error: err || null }); };

  // 1) push
  for (const r of rows.filter(x => x.channel === 'push')) {
    try {
      if (r.deleted || !r.user_id) { await done(r.id); continue; }
      const sr = await f(`${base}/rest/v1/push_subscriptions?user_id=eq.${encodeURIComponent(r.user_id)}&select=id,endpoint,p256dh,auth`, { headers: S });
      const subs = sr.ok ? await sr.json() : [];
      if (subs.length && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
        const title = clean((r.kind === 'aftale' ? 'Aftale: ' : '') + r.subject, 80);
        const body = clean((r.sender ? r.sender + ': ' : '') + (r.body || ((r.attachments || []).length ? 'Sendte et bilag' : '')), 180);
        const payload = { title, body, url: '/?t=' + r.thread_id, tag: 'conv-' + r.thread_id };
        const dead = [];
        await Promise.all(subs.map(async s => { const x = await send(s, payload, env, f); if (x.ok) out.push++; else if (x.gone) dead.push(s.id); }));
        if (dead.length) await f(`${base}/rest/v1/push_subscriptions?id=in.(${dead.join(',')})`, { method: 'DELETE', headers: S });
      }
      await done(r.id);
    } catch (e) { out.failed++; await done(r.id, 'push: ' + clean(e && e.message, 200)); }
  }

  // 2) mail – saml beskeder pr. modtager og samtale
  const groups = new Map();
  for (const r of rows.filter(x => x.channel === 'mail')) {
    const key = (r.user_id || r.email) + '|' + r.thread_id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    const row = list[list.length - 1];
    try {
      const live = list.filter(x => !x.deleted);
      if (!row.email || !live.length) { for (const x of list) await done(x.id); continue; }
      if (!env.RESEND_API_KEY) { for (const x of list) await done(x.id, 'RESEND_API_KEY mangler'); continue; }
      // bilag: hent fra lageret med service-nøglen (højst 5 filer / 15 MB samlet)
      const files = []; let total = 0;
      for (const m of live) for (const a of (m.attachments || [])) {
        if (files.length >= 5) break;
        if (!a.path || String(a.path).indexOf('..') >= 0) continue;
        try {
          const rr = await f(`${base}/storage/v1/object/conv-files/${a.path.split('/').map(encodeURIComponent).join('/')}`, { headers: S });
          if (!rr.ok) continue;
          const buf = Buffer.from(await rr.arrayBuffer());
          if (total + buf.length > 15 * 1024 * 1024) continue;
          total += buf.length; files.push({ filename: a.name || 'bilag', content: buf.toString('base64') });
        } catch { /* bilaget udelades – teksten sendes alligevel */ }
      }
      const payload = buildMail(env, { row, msgs: live, files });
      const rs = await f('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!rs.ok) { const t = (await rs.text()).slice(0, 200); throw new Error('Resend ' + rs.status + ' ' + t); }
      out.mail++;
      for (const x of list) await done(x.id);
    } catch (e) { out.failed++; for (const x of list) await done(x.id, clean(e && e.message, 250)); }
  }
  return out;
}
