// Netlify Function: crm-leadplaces (superadmin). Salgsmaskinen: Google Places -> CVRAPI -> hjemmeside -> mailudkast.
// POST { action:'search', query:'kloakmester Randers' }            -> { candidates:[{placeId,name,address,phone,website}] }
// POST { action:'process', segment, candidates:[...maks 4] }       -> { results:[{q,status,...}], drafted, cap, used }
// Sender ALDRIG mail. Reklamebeskyttede firmaer gemmes som telefon-lead. Kun generiske firma-mails bruges til første kontakt.
import { json, requireSuperadmin } from './_lib/crm-auth.mjs';
import { EMAIL, usedToday, createLeadDraft, createPhoneLead } from './_lib/leads.mjs';
import { mapFirm } from './cvr-lookup.mjs';
import { SOURCES } from './_lib/places.mjs';
import { readSite } from './_lib/site.mjs';

const SEG = ['enkeltmand', 'entreprenor', 'offentlig', 'butik', 'andet'];
const MIN_EMP = 2, MAX_EMP = 35, BRANCH = /^(42|43)/;
const hits = new Map();
function limited(uid, max = 120) { const now = Date.now(), a = (hits.get(uid) || []).filter(t => now - t < 3600_000); if (a.length >= max) { hits.set(uid, a); return true; } a.push(now); hits.set(uid, a); return false; }
const UA = { 'User-Agent': 'UniSjak Kontrolcenter (morten@unisjak.dk)', Accept: 'application/json' };
const norm = s => String(s || '').toLowerCase().replace(/\b(aps|a\/s|ivs|i\/s|k\/s|holding)\b/g, '').replace(/[^a-zæøå0-9]+/g, ' ').trim();

// "10 - 19" / "5" / "" -> [lo, hi] eller null
export function empRange(s) { const n = String(s ?? '').match(/\d+/g); if (!n) return null; const lo = +n[0], hi = n.length > 1 ? +n[1] : lo; return [lo, hi]; }
export function sizeOk(s) { const r = empRange(s); return !r || (r[1] >= MIN_EMP && r[0] <= MAX_EMP); }
export function sameFirm(firm, cand) {
  const addr = cand.address || '';
  if (firm.zip && new RegExp('\\b' + firm.zip + '\\b').test(addr)) return true;
  if (firm.city && addr.toLowerCase().includes(firm.city.toLowerCase())) return true;
  return false;
}
async function cvrLookup(q) {
  const r = await fetch('https://cvrapi.dk/api?country=dk&format=json&search=' + encodeURIComponent(q), { headers: UA, signal: AbortSignal.timeout(8000) });
  if (r.status === 429) { const e = new Error('limit'); e.code = 'limit'; throw e; }
  return mapFirm(await r.json());
}

export async function processCandidate(env, c, segment) {
  const name = String(c.name || '').slice(0, 160); if (!name) return { q: '?', status: 'fejl' };
  const site = c.website ? await readSite(c.website) : null;
  let firm = null;
  if (site && /^\d{8}$/.test(site.cvr)) firm = await cvrLookup(site.cvr);
  if (!firm) { firm = await cvrLookup(name); if (firm && !sameFirm(firm, c) && norm(firm.name) !== norm(name)) firm = null; }
  if (!firm) return { q: name, status: 'uklar match' };
  if (!firm.active) return { q: firm.name, status: 'ophørt' };
  if (!BRANCH.test(firm.industryCode || '')) return { q: firm.name, status: 'uden for branche' };
  if (!sizeOk(firm.employees)) return { q: firm.name, status: 'størrelse' };
  const extra = { website: c.website || null, phone: (c.phone || firm.phone || '').slice(0, 40) || null, address: [firm.address, firm.zip, firm.city].filter(Boolean).join(', ').slice(0, 200) || (c.address || null), industry_code: firm.industryCode || null, employees: firm.employees || null, specialties: (site && site.specialties) || [], place_id: c.placeId || null };
  if (firm.protected) { const st = await createPhoneLead(env, firm, segment, 'Google Places', extra); return { q: firm.name, status: st }; }
  const email = [site && site.email, firm.email].find(e => e && EMAIL.test(e)) || '';
  if (!email) return { q: firm.name, status: 'ingen mail' };
  firm.specialties = extra.specialties; firm.city = firm.city || '';
  const st = await createLeadDraft(env, firm, email.toLowerCase(), segment, 'Google Places', extra);
  return { q: firm.name, status: st, email: st === 'udkast' ? email : undefined };
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = process.env;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const auth = await requireSuperadmin(req, env); if (auth.err) return auth.err;
  if (limited(auth.user.id)) return json({ error: 'limit' }, 429);
  let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
  if (b.action === 'search') {
    const q = String(b.query || '').trim().slice(0, 120); if (q.length < 3) return json({ error: 'query' }, 400);
    try { return json({ ok: true, candidates: await SOURCES.places(env, q) }); }
    catch (e) { return json({ error: e.code === 'no_key' ? 'no_key' : 'upstream' }, e.code === 'no_key' ? 503 : 502); }
  }
  if (b.action !== 'process') return json({ error: 'action' }, 400);
  const segment = SEG.includes(b.segment) ? b.segment : 'entreprenor';
  const list = (Array.isArray(b.candidates) ? b.candidates : []).slice(0, 4);
  if (!list.length) return json({ error: 'empty' }, 400);
  let used = await usedToday(env); const cap = Number(env.LEAD_MAX_PER_DAY) || 25, results = [];
  await Promise.all(list.map(async c => {
    if (used >= cap) { results.push({ q: c.name, status: 'dagsloft' }); return; }
    try { const r = await processCandidate(env, c, segment); if (r.status === 'udkast') used++; results.push(r); }
    catch (e) { results.push({ q: c.name, status: e.code === 'limit' ? 'cvr-grænse' : 'fejl' }); }
  }));
  return json({ ok: true, results, drafted: results.filter(r => r.status === 'udkast').length, cap, used });
};
