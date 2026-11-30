// Netlify Function: crm-leadsuggest (superadmin). Finder emner i CVR efter branche og område – kun FORSLAG, intet oprettes.
// POST { branch: '432200', region: 'trekant'|'syd'|'hele', skip: 0 } -> { ok, items:[{cvr,name,city,employees,email,phone}], total }
// Kræver Virks gratis CVR-adgang (system-til-system): miljø VIRK_CVR_USER og VIRK_CVR_PASS. Uden dem: { error:'no_access' }.
// Reklamebeskyttede virksomheder, ophørte og dem uden mail udelades.
import { json, requireSuperadmin } from './_lib/crm-auth.mjs';

const BRANCH = { '432200': 'VVS og blikkenslager', '432100': 'El-installation', '433200': 'Tømrer og snedker', '412000': 'Entreprenør (bygninger)', '422100': 'Rør- og kloakanlæg', '439900': 'Specialiseret byggeri', '431100': 'Nedrivning' };
const REGION = { trekant: ['0621', '0630', '0607', '0510', '0573'], syd: ['0561', '0580', '0550', '0530', '0540', '0510', '0621', '0630', '0607'], hele: [] };
const hits = new Map();
function limited(uid, max = 30) { const now = Date.now(), a = (hits.get(uid) || []).filter(t => now - t < 3600_000); if (a.length >= max) { hits.set(uid, a); return true; } a.push(now); hits.set(uid, a); return false; }

export function buildQuery(branch, region, from) {
  const must = [{ term: { 'Vrvirksomhed.virksomhedMetadata.nyesteHovedbranche.branchekode': branch } },
    { term: { 'Vrvirksomhed.virksomhedMetadata.sammensatStatus': 'NORMAL' } }];
  const k = REGION[region] || [];
  if (k.length) must.push({ terms: { 'Vrvirksomhed.virksomhedMetadata.nyesteBeliggenhedsadresse.kommune.kommuneKode': k.map(Number) } });
  return { from, size: 40, _source: ['Vrvirksomhed.cvrNummer', 'Vrvirksomhed.reklamebeskyttet', 'Vrvirksomhed.virksomhedMetadata', 'Vrvirksomhed.telefonNummer', 'Vrvirksomhed.elektroniskPost'], query: { bool: { must } } };
}
const last = a => Array.isArray(a) && a.length ? a[a.length - 1] : null;
export function mapHit(h) {
  const v = h && h._source && h._source.Vrvirksomhed; if (!v || v.reklamebeskyttet) return null;
  const m = v.virksomhedMetadata || {}, adr = m.nyesteBeliggenhedsadresse || {};
  const email = ((last(v.elektroniskPost) || {}).kontaktoplysning || '').toLowerCase(), tel = (last(v.telefonNummer) || {}).kontaktoplysning || '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return null;
  return { cvr: String(v.cvrNummer).padStart(8, '0'), name: String((m.nyesteNavn || {}).navn || '').slice(0, 160), city: adr.postdistrikt || '', employees: (m.nyesteAarsbeskaeftigelse || {}).antalAnsatte ?? '', email, phone: tel };
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = process.env;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return json({ error: 'not configured' }, 500);
  const auth = await requireSuperadmin(req, env); if (auth.err) return auth.err;
  if (limited(auth.user.id)) return json({ error: 'limit' }, 429);
  if (!env.VIRK_CVR_USER || !env.VIRK_CVR_PASS) return json({ error: 'no_access' }, 503);
  let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const branch = BRANCH[b.branch] ? b.branch : '432200', region = REGION[b.region] ? b.region : 'trekant', from = Math.max(0, Math.min(5000, Number(b.skip) || 0));
  let d;
  try {
    const r = await fetch('http://distribution.virk.dk/cvr-permanent/virksomhed/_search', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(env.VIRK_CVR_USER + ':' + env.VIRK_CVR_PASS).toString('base64') }, body: JSON.stringify(buildQuery(branch, region, from)), signal: AbortSignal.timeout(20000) });
    if (r.status === 401 || r.status === 403) return json({ error: 'no_access' }, 503);
    if (!r.ok) return json({ error: 'upstream' }, 502);
    d = await r.json();
  } catch { return json({ error: 'upstream' }, 502); }
  const hits2 = (d.hits && d.hits.hits) || [];
  const have = new Set();
  const cvrs = hits2.map(mapHit).filter(Boolean);
  if (cvrs.length) {
    const base = env.SUPABASE_URL.replace(/\/+$/, ''), S = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY };
    const r = await fetch(`${base}/rest/v1/crm_accounts?cvr=in.(${cvrs.map(x => x.cvr).join(',')})&select=cvr`, { headers: S });
    if (r.ok) (await r.json()).forEach(x => have.add(x.cvr));
  }
  return json({ ok: true, items: cvrs.filter(x => !have.has(x.cvr)), total: (d.hits && d.hits.total && (d.hits.total.value ?? d.hits.total)) || 0, next: from + hits2.length });
};
