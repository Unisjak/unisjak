// Netlify Function: admin-user-email  (virksomhedens admin ser/ændrer login-e-mailen på en medarbejder)
// POST JSON { user_id }                 → { ok:true, email }
// POST JSON { user_id, email:"ny@…" }   → { ok:true, email }   (ændres med det samme; e-mailen regnes som bekræftet, da admin står inde for den)
// POST JSON { user_id, password } → { ok:true }  (admin sætter ny adgangskode, fx til en der har glemt den)
// Kun en aktiv admin i SAMME virksomhed. Ikke superadmin, ikke kladder uden konto. Miljø: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
import { json, UUID } from './_lib/crm-auth.mjs';

const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export default async (req, _ctx, deps = {}) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = deps.env || process.env, f = deps.fetch || fetch;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  let body; try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const uid = String(body?.user_id || ''); if (!UUID.test(uid)) return json({ error: 'user' }, 400);
  const want = body?.email == null ? null : String(body.email).trim().toLowerCase();
  const pw = body?.password == null ? null : String(body.password);
  if (pw != null && (pw.length < 8 || pw.length > 200)) return json({ error: 'password' }, 400);
  if (want != null && (!MAIL.test(want) || want.length > 200)) return json({ error: 'email' }, 400);
  const U = { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token };
  const SV = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  try {
    const r = await f(base + '/auth/v1/user', { headers: U }); if (!r.ok) return json({ error: 'unauthorized' }, 401);
    const me = await r.json(); if (!me?.id) return json({ error: 'unauthorized' }, 401);
    const q = async id => { const x = await f(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}&select=id,company_id,role,active,is_draft,is_superadmin`, { headers: SV }); return x.ok ? (await x.json())?.[0] : null; };
    const [caller, target] = await Promise.all([q(me.id), q(uid)]);
    if (!caller || caller.active !== true || caller.role !== 'admin' || !caller.company_id) return json({ error: 'forbidden' }, 403);
    if (!target || target.company_id !== caller.company_id || target.is_superadmin === true || target.is_draft === true) return json({ error: 'forbidden' }, 403);
    if (pw != null) {
      const p = await f(`${base}/auth/v1/admin/users/${uid}`, { method: 'PUT', headers: SV, body: JSON.stringify({ password: pw }) });
      if (!p.ok) { console.error('admin-user-email pw', p.status); return json({ error: 'upstream' }, 502); }
      return json({ ok: true });
    }
    if (want == null) {
      const g = await f(`${base}/auth/v1/admin/users/${uid}`, { headers: SV }); if (!g.ok) return json({ error: 'upstream' }, 502);
      return json({ ok: true, email: String((await g.json())?.email || '') });
    }
    const p = await f(`${base}/auth/v1/admin/users/${uid}`, { method: 'PUT', headers: SV, body: JSON.stringify({ email: want, email_confirm: true }) });
    if (p.status === 422 || p.status === 409) return json({ error: 'taken' }, 409);
    if (!p.ok) { console.error('admin-user-email', p.status, (await p.text()).slice(0, 200)); return json({ error: 'upstream' }, 502); }
    return json({ ok: true, email: String((await p.json())?.email || want) });
  } catch (e) { console.error('admin-user-email', e?.name || e); return json({ error: 'upstream' }, 502); }
};
