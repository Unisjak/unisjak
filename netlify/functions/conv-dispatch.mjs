// Netlify Function: conv-dispatch – kaldes af appen lige efter en besked er sendt, så push/mail går med det samme.
// Kræver en indlogget, aktiv bruger. Funktionen behandler kun kø-rækker, der allerede er forfaldne (sikkert at kalde flere gange).
import { json } from './_lib/crm-auth.mjs';
import { processQueue } from './_lib/conv.mjs';

const hits = new Map();
function limited(uid, max = 400) {
  const now = Date.now(), arr = (hits.get(uid) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(uid, arr); return true; }
  arr.push(now); hits.set(uid, arr); return false;
}

export default async (req, _ctx, deps = {}) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = deps.env || process.env, f = deps.fetch || fetch;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  const U = { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token };
  let user, prof;
  try {
    const r = await f(base + '/auth/v1/user', { headers: U }); if (!r.ok) return json({ error: 'unauthorized' }, 401); user = await r.json();
    const p = await f(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=active,company_id`, { headers: U }); prof = p.ok ? (await p.json())?.[0] : null;
  } catch { return json({ error: 'auth' }, 502); }
  if (!user?.id || !prof || prof.active !== true) return json({ error: 'forbidden' }, 403);
  if (limited(user.id)) return json({ error: 'limit' }, 429);
  try { return json({ ok: true, ...(await processQueue(env, deps)) }); } catch (e) { console.error('conv-dispatch', e && e.message); return json({ error: 'failed' }, 502); }
};
