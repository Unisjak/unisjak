// Netlify Function: sa-admin-email  (superadmin skifter første admins login-e-mail hos en kunde, fx før kunden får adgang)
// POST JSON { company_id }                → { ok:true, email, name }     (viser nuværende)
// POST JSON { company_id, email:"ny@…" }  → { ok:true, email }           (ændres med det samme; regnes som bekræftet)
// Kun indlogget, aktiv superadmin. Miljø: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
import { json, UUID, requireSuperadmin } from './_lib/crm-auth.mjs';

const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = process.env;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const a = await requireSuperadmin(req, env); if (a.err) return a.err;
  let body; try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const cid = String(body?.company_id || ''); if (!UUID.test(cid)) return json({ error: 'company' }, 400);
  const want = body?.email == null ? null : String(body.email).trim().toLowerCase();
  if (want != null && (!MAIL.test(want) || want.length > 200)) return json({ error: 'email' }, 400);
  const SV = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  try {
    const q = await fetch(`${a.base}/rest/v1/profiles?company_id=eq.${cid}&role=eq.admin&is_draft=eq.false&active=eq.true&select=id,full_name&order=created_at.asc&limit=1`, { headers: SV });
    const adm = q.ok ? (await q.json())?.[0] : null;
    if (!adm) return json({ error: 'noadmin' }, 404);       // ingen admin har oprettet login endnu
    const g = await fetch(`${a.base}/auth/v1/admin/users/${adm.id}`, { headers: SV }); if (!g.ok) return json({ error: 'upstream' }, 502);
    const cur = String((await g.json())?.email || '');
    if (want == null) return json({ ok: true, email: cur, name: adm.full_name || '' });
    const p = await fetch(`${a.base}/auth/v1/admin/users/${adm.id}`, { method: 'PUT', headers: SV, body: JSON.stringify({ email: want, email_confirm: true }) });
    if (p.status === 422 || p.status === 409) return json({ error: 'exists' }, 409);
    if (!p.ok) return json({ error: 'upstream' }, 502);
    return json({ ok: true, email: want });
  } catch (e) { console.error('sa-admin-email', e?.name || e); return json({ error: 'upstream' }, 502); }
};
