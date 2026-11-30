// Netlify Function: crm-leadfinder (superadmin). Salgsmaskinen v1.
// POST { lines: "12345678\nFirma ApS\n87654321 mail@firma.dk", segment: 'entreprenor'|'enkeltmand'|... }
// For hver linje: CVR-opslag -> spring dubletter/afmeldte/uden mail over -> opret lead + kontakt -> første mail som UDKAST i godkendelseskøen.
// Sender aldrig noget selv. Dagsloft: LEAD_MAX_PER_DAY (standard 25). Miljø: SUPABASE_*, valgfri ANTHROPIC_API_KEY.
import { json, requireSuperadmin, serviceRpc, fillTpl } from './_lib/crm-auth.mjs';
import { mapFirm } from './cvr-lookup.mjs';
import { draftFirst } from './_lib/ai-draft.mjs';

const SEG = ['enkeltmand', 'entreprenor', 'offentlig', 'butik', 'andet'];
const EMAIL = /^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;]+$/;
const hits = new Map();
function limited(uid, max = 20) { const now = Date.now(), a = (hits.get(uid) || []).filter(t => now - t < 3600_000); if (a.length >= max) { hits.set(uid, a); return true; } a.push(now); hits.set(uid, a); return false; }

export function parseLines(txt) {
  const out = [], seen = new Set();
  for (const raw of String(txt || '').split(/\r?\n/)) {
    const l = raw.trim(); if (!l) continue;
    const em = (l.match(/[^\s,;<>"]+@[^\s,;<>"]+\.[^\s,;<>"]+/) || [])[0] || '';
    const cvr = (l.replace(/[\s.-]/g, '').match(/(?:^|\D)(\d{8})(?:\D|$)/) || [])[1] || '';
    const name = l.replace(em, '').replace(/[,;]+/g, ' ').trim();
    const key = cvr || name.toLowerCase(); if (!key || seen.has(key)) continue; seen.add(key);
    out.push({ q: cvr || name.slice(0, 120), email: EMAIL.test(em) ? em.toLowerCase() : '' });
  }
  return out;
}

export const FIRST_TPL = { subject: 'Timer og KS til {virksomhed}', body: 'Hej {navn},\n\nJeg er rørlægger og har selv bygget UniSjak: en enkel app til timer, KS og opgaver på pladsen – så man slipper for papirer og sene aftenopgør.\n\nVil I prøve den gratis i en måned med {virksomhed}? Svar blot på denne mail, så sætter jeg jer op.\n\nMorten, UniSjak\nunisjak.dk\n\nSvar STOP, hvis du ikke vil høre fra mig igen.' };

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = process.env;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const auth = await requireSuperadmin(req, env); if (auth.err) return auth.err;
  if (limited(auth.user.id)) return json({ error: 'limit' }, 429);
  let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const items = parseLines(b.lines).slice(0, 15);
  if (!items.length) return json({ error: 'empty' }, 400);
  const segment = SEG.includes(b.segment) ? b.segment : 'entreprenor';
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const S = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  const get = async p => { const r = await fetch(base + '/rest/v1/' + p, { headers: S }); return r.ok ? r.json() : []; };
  const rpc = serviceRpc(env);
  const since = new Date(Date.now() - 86400_000).toISOString();
  const cnt = await fetch(`${base}/rest/v1/agent_queue?agent=eq.leadfinder&created_at=gte.${since}&select=id`, { headers: { ...S, Prefer: 'count=exact', Range: '0-0' } });
  let used = Number((cnt.headers.get('content-range') || '').split('/')[1]) || 0;
  const cap = Number(env.LEAD_MAX_PER_DAY) || 25;
  const res = [];
  for (const it of items) {
    if (used >= cap) { res.push({ q: it.q, status: 'dagsloft' }); continue; }
    let firm;
    try {
      const r = await fetch('https://cvrapi.dk/api?country=dk&format=json&search=' + encodeURIComponent(it.q), { headers: { 'User-Agent': 'UniSjak Kontrolcenter (morten@unisjak.dk)', Accept: 'application/json' } });
      if (r.status === 429) { res.push({ q: it.q, status: 'cvr-grænse' }); break; }
      const d = await r.json(); firm = mapFirm(d);
    } catch { res.push({ q: it.q, status: 'cvr-fejl' }); continue; }
    if (!firm) { res.push({ q: it.q, status: 'ikke fundet' }); continue; }
    if (!firm.active) { res.push({ q: firm.name, status: 'ophørt' }); continue; }
    const email = (it.email || firm.email || '').toLowerCase();
    if (!EMAIL.test(email)) { res.push({ q: firm.name, status: 'ingen mail' }); continue; }
    if ((await get(`mail_suppressions?email=eq.${encodeURIComponent(email)}&select=email`)).length) { res.push({ q: firm.name, status: 'afmeldt' }); continue; }
    if ((await get(`crm_accounts?cvr=eq.${firm.cvr}&select=id`)).length || (await get(`crm_contacts?email=eq.${encodeURIComponent(email)}&select=id`)).length) { res.push({ q: firm.name, status: 'findes allerede' }); continue; }
    const ar = await fetch(base + '/rest/v1/crm_accounts', { method: 'POST', headers: { ...S, Prefer: 'return=representation' }, body: JSON.stringify({ name: firm.name.slice(0, 160), stage: 'lead', segment, cvr: firm.cvr, source: 'Leadfinder', next_followup: new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10) }) });
    const acc = ar.ok ? (await ar.json())[0] : null;
    if (!acc) { res.push({ q: firm.name, status: 'fejl' }); continue; }
    await fetch(base + '/rest/v1/crm_contacts', { method: 'POST', headers: S, body: JSON.stringify({ account_id: acc.id, name: '', email }) });
    await fetch(base + '/rest/v1/crm_events', { method: 'POST', headers: S, body: JSON.stringify({ account_id: acc.id, kind: 'system', text: `Fundet af leadfinder (CVR ${firm.cvr}${firm.industry ? ', ' + firm.industry : ''}${firm.city ? ', ' + firm.city : ''})` }) });
    let body = null, how = 'skabelon';
    if (env.ANTHROPIC_API_KEY) { try { body = await draftFirst(env, firm); if (body) how = 'AI'; } catch (e) { console.error('leadfinder AI', e && e.message); } }
    if (!body) body = fillTpl(FIRST_TPL.body, '', firm.name);
    const id = await rpc('agent_queue_add', { p_agent: 'leadfinder', p_account: acc.id, p_thread: null, p_to: email, p_subject: fillTpl(FIRST_TPL.subject, '', firm.name), p_body: body, p_reason: `Første mail (${how}) · CVR ${firm.cvr}`, p_dedupe: 'first:' + firm.cvr });
    used++; res.push({ q: firm.name, status: id.ok ? 'udkast' : 'fejl', email });
  }
  return json({ ok: true, results: res, drafted: res.filter(r => r.status === 'udkast').length, cap, used });
};
