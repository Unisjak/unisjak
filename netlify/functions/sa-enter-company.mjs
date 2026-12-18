// Netlify Function: sa-enter-company  (superadmin går ind i en kundes konto som kundens admin, uden at kende en kode eller bruge sin egen mail)
// POST JSON { company_id } → { ok:true, link, login, name, created }
//   - Har kunden en rigtig admin, laves et engangs-login-link til den admin (adgangskoden ændres ikke).
//   - Er kunden lige oprettet (admin endnu ikke inviteret/accepteret), aktiveres admin-brugeren med den e-mail, der blev skrevet ved oprettelsen,
//     og kunden står bagefter som normalt oprettet. Senere skiftes e-mailen til kundens egen under "Skift admins e-mail".
// Der sendes ingen mail eller SMS herfra. Linket gives kun til superadmin og virker kort tid, én gang.
// Kun indlogget, aktiv superadmin. Miljø: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
import { json, UUID, requireSuperadmin } from './_lib/crm-auth.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = process.env;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const a = await requireSuperadmin(req, env); if (a.err) return a.err;
  let body; try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const cid = String(body?.company_id || ''); if (!UUID.test(cid)) return json({ error: 'company' }, 400);
  const SV = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  const site = new URL(req.url).origin;
  const magic = async (email) => {
    const l = await fetch(`${a.base}/auth/v1/admin/generate_link`, { method: 'POST', headers: SV, body: JSON.stringify({ type: 'magiclink', email, redirect_to: site }) });
    if (!l.ok) return null; const j = await l.json().catch(() => ({}));
    const link = String(j?.action_link || ''); return /^https:\/\//.test(link) ? { link, id: j?.id || j?.user?.id || '' } : null;
  };
  try {
    const q = await fetch(`${a.base}/rest/v1/profiles?company_id=eq.${cid}&role=eq.admin&active=eq.true&select=id,full_name,is_draft&order=is_draft.asc,created_at.asc&limit=1`, { headers: SV });
    const adm = q.ok ? (await q.json())?.[0] : null;
    if (!adm) return json({ error: 'noadmin' }, 404);
    let email = '', created = false;
    if (!adm.is_draft) {
      const g = await fetch(`${a.base}/auth/v1/admin/users/${adm.id}`, { headers: SV }); if (!g.ok) return json({ error: 'upstream', step: 'getuser' }, 502);
      email = String((await g.json())?.email || '').toLowerCase();
    } else {
      // admin er kun oprettet som kladde med en åben invitation: aktivér den med invitationens e-mail
      const iq = await fetch(`${a.base}/rest/v1/invitations?profile_id=eq.${adm.id}&company_id=eq.${cid}&accepted_at=is.null&select=email&order=created_at.desc&limit=1`, { headers: SV });
      email = String((iq.ok ? (await iq.json())?.[0]?.email : '') || '').toLowerCase(); if (!email) return json({ error: 'noinvite' }, 404);
      const pw = crypto.randomUUID() + crypto.randomUUID();
      let uid = '';
      const c = await fetch(`${a.base}/auth/v1/admin/users`, { method: 'POST', headers: SV, body: JSON.stringify({ email, password: pw, email_confirm: true }) });
      if (c.ok) uid = (await c.json())?.id || '';
      else if (c.status === 422 || c.status === 409) { const m = await magic(email); uid = m?.id || ''; if (uid) { const p = await fetch(`${a.base}/auth/v1/admin/users/${uid}`, { method: 'PUT', headers: SV, body: JSON.stringify({ password: pw, email_confirm: true }) }); if (!p.ok) uid = ''; } }
      if (!uid) return json({ error: 'upstream', step: 'createuser ' + c.status }, 502);
      const t = await fetch(`${a.base}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pw }) });
      const tok = t.ok ? (await t.json())?.access_token : ''; if (!tok) return json({ error: 'upstream', step: 'signin ' + t.status }, 502);
      const acc = await fetch(`${a.base}/rest/v1/rpc/accept_invitation`, { method: 'POST', headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: '{}' });
      if (!acc.ok) { console.error('sa-enter accept', acc.status); return json({ error: 'accept' }, 409); }
      created = true;
    }
    if (!email) return json({ error: 'upstream' }, 502);
    const m = await magic(email); if (!m) return json({ error: 'upstream', step: 'link' }, 502);
    // Kundens admin skal kunne se i aktivitetsloggen, at UniSjak support har været inde på kontoen
    await fetch(`${a.base}/rest/v1/activity_log`, { method: 'POST', headers: { ...SV, Prefer: 'return=minimal' },
      body: JSON.stringify({ company_id: cid, action: 'support', entity: 'support', label: 'UniSjak support loggede ind på kontoen for at hjælpe' }) })
      .then(r => { if (!r.ok) console.error('sa-enter activity_log', r.status); }).catch(() => {});
    return json({ ok: true, link: m.link, login: email, name: adm.full_name || '', created });
  } catch (e) { console.error('sa-enter-company', e?.name || e); return json({ error: 'upstream' }, 502); }
};
