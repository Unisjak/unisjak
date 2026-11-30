// Netlify Function: voice-transcribe  (tale -> dansk tekst via OpenAI, med fagordforråd til rørlæggere/håndværkere)
// POST <rå lyd> (Content-Type: audio/webm | audio/mp4 | audio/ogg | audio/wav …)   ?kind=timer|materiale   &hint=ekstra ord (valgfrit, kommasepareret)
// Svar: { ok:true, text, data? }  (data = felter tolket af AI for kind timer|materiale|ks|shift|case; &today=YYYY-MM-DD) – kræver indlogget, aktiv bruger. Maks. 5 MB lyd (Netlify tillader ca. 6 MB), ca. 2 min.
// Miljø (Netlify → Site configuration → Environment variables):
//   OPENAI_API_KEY            (påkrævet – hemmelig)
//   OPENAI_TRANSCRIBE_MODEL   (valgfri – standard gpt-4o-transcribe; alternativ whisper-1 eller gpt-4o-mini-transcribe)
//   OPENAI_STRUCT_MODEL       (valgfri – standard gpt-4o-mini; tolker teksten til felter. Sæt til 'off' for kun at transskribere)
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
const BASE = 'Dansk håndværker på byggeplads (rørlægger/VVS) taler om arbejdstimer eller materialer. Ord kan være: PEX, PEM, PP, PVC, KLP, muffe, knæ, T-stykke, reduktion, fordelerrør, gulvvarme, brønd, dræn, Wavin, Geberit, Uponor, Grundfos, Ahlsell, Lemvigh-Müller.';
const STRUCT = {
  timer: `Du tolker en dansk håndværkers indtalte timeregistrering. Svar KUN med JSON: {"start":"HH:MM"|null,"end":"HH:MM"|null,"pause":heltal minutter|null,"date":"YYYY-MM-DD"|null,"extra":true|false,"notes":"kort beskrivelse af arbejdet uden tider"}. 24-timers ur. Det er en arbejdsdag: "fra seks til halv fire" = 06:00-15:30; "syv til tre" = 07:00-15:00; sluttid er altid efter starttid. "halv fire" = 15:30 (eller 03:30 kun hvis starten er før); "kvart over syv" = 07:15; "kvart i tre" = 14:45. "halv times pause" = 30; "en times pause" = 60; "ingen pause" = 0. date kun hvis en dag nævnes (i går, mandag, 12. november) – udregnet ud fra i dag. extra = true hvis ekstraarbejde, tillægsarbejde, tillæg eller merarbejde nævnes. Opfind ikke noget: det der ikke er sagt er null / tom streng.`,
  materiale: `Du tolker en dansk håndværkers indtalte materialeregistrering (modtaget/brugt materiale). Svar KUN med JSON: {"items":[{"name":"materiale","quantity":"mængde + enhed, fx 20 m, 10 stk"}],"location":"hvor/leveret til"|"","note":"leverandør, følgeseddel el.lign."}. Hver forskellig vare er sin egen post i items. Ret åbenlyse talegenkendelsesfejl i fagord (PEX, muffe, knæ, T-stykke, fordelerrør, Wavin, Geberit, Uponor). Tal skrives som tal (tyve = 20). Opfind ikke noget.`,
  ks: `Du tolker en dansk håndværkers indtalte kvalitetssikringspunkt. Svar KUN med JSON: {"title":"kort overskrift","note":"hele beskrivelsen","category":"Udførelse"|"Afvigelse"|"Sikkerhed"|"Før/efter"|"Dokumentation"|null}. Afvigelse = fejl/mangel/skade; Sikkerhed = fare/PPE/afspærring. Opfind ikke noget.`,
  shift: `Du tolker en indtalt vagt. Svar KUN med JSON: {"start":"HH:MM"|null,"end":"HH:MM"|null,"project_number":"sagsnummer"|"","note":"besked"}. 24-timers ur.`,
  case: `Du tolker en indtalt ny sag. Svar KUN med JSON: {"number":"sagsnummer"|"","name":"navn/adresse med stort begyndelsesbogstav"}.`
};
async function structure(f, env, kind, text, today) {
  const sys = STRUCT[kind]; if (!sys || String(env.OPENAI_STRUCT_MODEL || '').toLowerCase() === 'off' || text.length < 3) return null;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 7000);
  try {
    const r = await f('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: ctl.signal, headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.OPENAI_STRUCT_MODEL || 'gpt-4o-mini', temperature: 0, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sys + (today ? ` I dag er ${today}.` : '') }, { role: 'user', content: text }] }) });
    if (!r.ok) { console.error('openai-struct', r.status); return null; }
    const j = await r.json(); const d = JSON.parse(j?.choices?.[0]?.message?.content || 'null');
    return d && typeof d === 'object' && !Array.isArray(d) ? d : null;
  } catch (e) { console.error('struct', e?.name || e); return null; } finally { clearTimeout(t); }
}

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
    const kind = String(url.searchParams.get('kind') || '');
    const today = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('today') || '') ? url.searchParams.get('today') : '';
    const data = text ? await structure(f, env, kind, text, today) : null;
    return json(data ? { ok: true, text, data } : { ok: true, text });
  } catch (e) { console.error('voice-transcribe', e); return json({ error: 'failed' }, 502); }
};
