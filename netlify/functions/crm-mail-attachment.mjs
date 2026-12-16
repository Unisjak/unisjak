// Netlify Function: crm-mail-attachment  (superadmin henter et signeret download-link til en vedhæftning på en indgående mail)
// Body: { message_id: uuid, index: number }  ->  { ok, url, filename, content_type, size }
// Kun en indlogget, aktiv superadmin. Linket kommer fra Resend og udløber efter kort tid.
import { requireSuperadmin, json, UUID } from './_lib/crm-auth.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = process.env;
  if (!env.RESEND_API_KEY || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const a = await requireSuperadmin(req, env); if (a.err) return a.err;
  let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
  if (!UUID.test(String(b.message_id || ''))) return json({ error: 'message' }, 400);
  const idx = Number.isInteger(b.index) ? b.index : -1;
  const S = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY };
  let m;
  try {
    const r = await fetch(`${a.base}/rest/v1/mail_messages?id=eq.${b.message_id}&direction=eq.in&select=resend_id,attachments`, { headers: S });
    m = r.ok ? (await r.json())?.[0] : null;
  } catch { return json({ error: 'db' }, 502); }
  const att = m && Array.isArray(m.attachments) ? m.attachments[idx] : null;
  if (!m?.resend_id || !att?.id) return json({ error: 'not found' }, 404);
  try {
    const r = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(m.resend_id)}/attachments/${encodeURIComponent(att.id)}`, { headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY } });
    if (!r.ok) { console.error('att', r.status, (await r.text()).slice(0, 200)); return json({ error: 'upstream' }, 502); }
    const j = await r.json();
    if (!j.download_url) return json({ error: 'upstream' }, 502);
    if (b.data === true) {   // filen selv som base64 (til fremviseren, hvis browseren ikke må hente linket direkte); maks ca. 4 MB
      const f = await fetch(j.download_url);
      if (!f.ok) return json({ error: 'upstream' }, 502);
      const buf = Buffer.from(await f.arrayBuffer());
      if (buf.length > 4000000) return json({ error: 'too big' }, 413);
      return json({ ok: true, b64: buf.toString('base64'), filename: j.filename || att.filename, content_type: j.content_type || att.content_type });
    }
    return json({ ok: true, url: j.download_url, filename: j.filename || att.filename, content_type: j.content_type || att.content_type, size: j.size || att.size || null });
  } catch (e) { console.error(e); return json({ error: 'upstream' }, 502); }
};
