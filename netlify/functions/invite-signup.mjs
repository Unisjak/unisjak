// Netlify Function: invite-signup  (ny medarbejder opretter sin konto fra invitationslinket – uden at skulle bekræfte via e-mail)
// POST JSON { inv:"<invitations.id>", password, name? } → { ok:true, email }   (klienten logger derefter ind med e-mail + adgangskode)
// Sikkerhed: invitations.id er et tilfældigt uuid, som kun står i linket, admin har sendt (SMS/mail). Linket erstatter e-mailbekræftelsen.
// Kræver en åben, ikke udløbet invitation. Findes e-mailen allerede som konto → 409 (så kan ingen overtage en eksisterende konto). Miljø: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
import { json, UUID } from './_lib/crm-auth.mjs';

export default async (req, _ctx, deps = {}) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = deps.env || process.env, f = deps.fetch || fetch;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  let body; try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const inv = String(body?.inv || ''), password = String(body?.password || '');
  if (!UUID.test(inv)) return json({ error: 'invite' }, 400);
  if (password.length < 8 || password.length > 200) return json({ error: 'password' }, 400);
  const SV = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  try {
    const q = await f(`${base}/rest/v1/invitations?id=eq.${inv}&accepted_at=is.null&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=id,email,full_name`, { headers: SV });
    if (!q.ok) return json({ error: 'upstream' }, 502);
    const row = (await q.json())?.[0];
    if (!row || !row.email) return json({ error: 'invite' }, 404);
    const name = String(body?.name || row.full_name || '').trim().slice(0, 120);
    const p = await f(`${base}/auth/v1/admin/users`, { method: 'POST', headers: SV, body: JSON.stringify({ email: String(row.email).toLowerCase(), password, email_confirm: true, user_metadata: { full_name: name } }) });
    if (p.status === 422 || p.status === 409) return json({ error: 'exists' }, 409);
    if (!p.ok) { console.error('invite-signup', p.status, (await p.text()).slice(0, 200)); return json({ error: 'upstream' }, 502); }
    return json({ ok: true, email: String(row.email).toLowerCase() });
  } catch (e) { console.error('invite-signup', e?.name || e); return json({ error: 'upstream' }, 502); }
};
