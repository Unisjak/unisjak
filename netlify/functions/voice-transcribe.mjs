// Netlify Function: voice-transcribe  (tale -> dansk tekst via OpenAI, med fagordforråd til rørlæggere/håndværkere)
// POST <rå lyd> (Content-Type: audio/webm | audio/mp4 | audio/ogg | audio/wav …)   ?kind=timer|materiale   &hint=ekstra ord (valgfrit, kommasepareret)
// Svar: { ok:true, text } – kræver indlogget, aktiv bruger. Maks. 5 MB lyd (Netlify tillader ca. 6 MB), ca. 2 min.
// Miljø (Netlify → Site configuration → Environment variables):
//   OPENAI_API_KEY            (påkrævet – hemmelig)
//   OPENAI_TRANSCRIBE_MODEL   (valgfri – standard gpt-4o-transcribe; alternativ whisper-1 eller gpt-4o-mini-transcribe)
//   SUPABASE_URL, SUPABASE_ANON_KEY  (findes allerede)
import { json } from './_lib/crm-auth.mjs';

const MAX = 5 * 1024 * 1024;
const hits = new Map();
function limited(uid, max = 120) {
  const now = Date.now(), arr = (hits.get(uid) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(uid, arr); return true; }
  arr.push(now); hits.set(uid, arr); return false;
}
const EXT = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a', 'audio/aac': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3' };
const BASE = 'Dansk byggeplads. Rørlægger og VVS: PEX, PEM, PP, PVC, KLP, muffe, knæ, bøjning, T-stykke, reduktion, nippel, fordelerrør, gulvvarme, brønd, dræn, spildevand, regnvand, kloak, fittings, Wavin, Geberit, Uponor, Grundfos, Ahlsell, Lemvigh-Müller, Solar, Danfoss. Enheder: meter, stk, rulle, pakke, liter. Timer: ekstraarbejde, tillægsarbejde, merarbejde, pause, kørsel, diæt, fra klokken, til klokken.';

export default async (req, _ctx, deps = {}) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = deps.env || process.env, f = deps.fetch || fetch;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return json({ error: 'not configured' }, 500);
  if (!env.OPENAI_API_KEY) return json({ error: 'not configured', detail: 'OPENAI_API_KEY mangler' }, 503);
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  const U = { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token };
  let user, me;
  try {
    const r = await f(base + '/auth/v1/user', { headers: U }); if (!r.ok) return json({ error: 'unauthorized' }, 401); user = await r.json();
    const p = await f(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=company_id,active`, { headers: U }); me = p.ok ? (await p.json())?.[0] : null;
  } catch { return json({ error: 'auth' }, 502); }
  if (!user?.id || !me || me.active !== true) return json({ error: 'forbidden' }, 403);
  if (limited(user.id)) return json({ error: 'limit' }, 429);

  const ct = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const ext = EXT[ct];
  if (!ext) return json({ error: 'format' }, 415);
  let buf; try { buf = await req.arrayBuffer(); } catch { return json({ error: 'body' }, 400); }
  if (!buf.byteLength || buf.byteLength < 800) return json({ error: 'empty' }, 400);
  if (buf.byteLength > MAX) return json({ error: 'too large' }, 413);

  const url = new URL(req.url);
  const hint = String(url.searchParams.get('hint') || '').replace(/[\r\n\t]+/g, ' ').slice(0, 400);
  const prompt = (BASE + (hint ? ' Ord: ' + hint : '')).slice(0, 900);
  const fd = new FormData();
  fd.append('file', new Blob([buf], { type: ct }), 'tale.' + ext);
  fd.append('model', env.OPENAI_TRANSCRIBE_MODEL || 'gpt-4o-transcribe');
  fd.append('language', 'da');
  fd.append('temperature', '0');
  fd.append('prompt', prompt);
  fd.append('response_format', 'json');
  try {
    const r = await f('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY }, body: fd });
    if (!r.ok) { console.error('openai', r.status, (await r.text()).slice(0, 300)); return json({ error: 'upstream', status: r.status }, 502); }
    const out = await r.json();
    const text = String(out?.text || '').replace(/\s+/g, ' ').trim().slice(0, 2000);
    return json({ ok: true, text });
  } catch (e) { console.error('voice-transcribe', e); return json({ error: 'failed' }, 502); }
};
