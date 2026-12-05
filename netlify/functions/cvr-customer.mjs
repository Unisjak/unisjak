// Netlify Function: cvr-customer  (en virksomheds admin/leder slår en kunde op i CVR via cvrapi.dk på navn eller CVR-nummer)
// POST { q: "Munck Havne" | "12345678" }  ->  { ok:true, firm:{ cvr, name, address, zip, city, phone, email, ... } | null }
// Kun en indlogget, aktiv admin/projektchef/projektleder. Kun åbne virksomhedsdata (ingen personer).
import { json } from './_lib/crm-auth.mjs';
import { mapFirm } from './cvr-lookup.mjs';

const hits = new Map();
function limited(uid, max = 60) {
  const now = Date.now(), arr = (hits.get(uid) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(uid, arr); return true; }
  arr.push(now); hits.set(uid, arr); return false;
}
const clean = (s, n = 200) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, n);

export default async (req, _ctx, deps = {}) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = deps.env || process.env, f = deps.fetch || fetch;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return json({ error: 'not configured' }, 500);
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  const H = { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token };
  let user, me;
  try {
    const r = await f(base + '/auth/v1/user', { headers: H }); if (!r.ok) return json({ error: 'unauthorized' }, 401); user = await r.json();
    const p = await f(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=active,role`, { headers: H }); me = p.ok ? (await p.json())?.[0] : null;
  } catch { return json({ error: 'auth' }, 502); }
  if (!user?.id || !me || me.active !== true || !['admin', 'projektchef', 'projektleder'].includes(me.role)) return json({ error: 'forbidden' }, 403);
  if (limited(user.id)) return json({ error: 'limit' }, 429);
  let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const q = clean(b.q, 120); if (q.length < 2) return json({ error: 'q' }, 400);
  let d;
  try {
    const r = await f('https://cvrapi.dk/api?country=dk&format=json&search=' + encodeURIComponent(q), { headers: { 'User-Agent': 'UniSjak Kundeoversigt (hej@unisjak.dk)', Accept: 'application/json' } });
    if (r.status === 429) return json({ error: 'limit' }, 429);
    d = await r.json();
  } catch { return json({ error: 'upstream' }, 502); }
  if (d && d.error === 'NOT_FOUND') return json({ ok: true, firm: null });
  const firm = mapFirm(d);
  return json(firm ? { ok: true, firm } : { error: 'upstream' }, firm ? 200 : 502);
};
