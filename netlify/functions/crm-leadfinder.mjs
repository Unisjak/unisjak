// Netlify Function: crm-leadfinder (superadmin). Salgsmaskinen v1.
// POST { lines: "12345678\nFirma ApS\n87654321 mail@firma.dk", segment: 'entreprenor'|'enkeltmand'|... }
// For hver linje: CVR-opslag -> spring dubletter/afmeldte/uden mail over -> opret lead + kontakt -> første mail som UDKAST i godkendelseskøen.
// Sender aldrig noget selv. Dagsloft: LEAD_MAX_PER_DAY (standard 25). Miljø: SUPABASE_*, valgfri ANTHROPIC_API_KEY.
import { json, requireSuperadmin } from './_lib/crm-auth.mjs';
import { EMAIL, usedToday, createLeadDraft } from './_lib/leads.mjs';
import { mapFirm } from './cvr-lookup.mjs';

const SEG = ['enkeltmand', 'entreprenor', 'offentlig', 'butik', 'andet'];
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
  let used = await usedToday(env);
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
    const st = await createLeadDraft(env, firm, email, segment);
    if (st !== 'udkast') { res.push({ q: firm.name, status: st }); continue; }
    used++; res.push({ q: firm.name, status: 'udkast', email });
  }
  return json({ ok: true, results: res, drafted: res.filter(r => r.status === 'udkast').length, cap, used });
};
