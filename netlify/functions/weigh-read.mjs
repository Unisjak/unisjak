// Netlify Function: weigh-read  (læser en vejeseddel og finder nettovægten – til vognmænd)
// POST JSON { image: "data:image/jpeg;base64,..." }   (billedet er komprimeret i appen og gemmes ikke her)
// Svar: { ok:true, net_tons, gross_tons, tare_tons, ticket_no, date, material, site, plate, notes }
// Miljø: OPENAI_API_KEY (påkrævet), OPENAI_VISION_MODEL (valgfri – standard gpt-4o), SUPABASE_URL, SUPABASE_ANON_KEY
import { json } from './_lib/crm-auth.mjs';

const MAX_B64 = 5.5 * 1024 * 1024;
const hits = new Map();
function limited(uid, max = 120) {
  const now = Date.now(), arr = (hits.get(uid) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(uid, arr); return true; }
  arr.push(now); hits.set(uid, arr); return false;
}
const SYS = `Du læser en vejeseddel fra en grusgrav, et asfaltværk, en betonstation, en genbrugsplads eller en anden brovægt. Den kan være på dansk (vejeseddel), tysk (Wiegeschein/Wägeschein: Brutto, Tara, Netto), svensk (vågsedel: brutto, tara, netto), norsk (veieseddel) eller finsk (punnituslippu: brutto, tara, netto). Aflæs:
- net: nettovægt (det, lastbilen har læsset). Står den ikke, men brutto og tara står, så udelad net – det regnes ud bagefter.
- gross: bruttovægt (vægt med læs).
- tare: tara/egenvægt (tom bil).
- unit: enheden vægtene står i: "kg" eller "t" (ton).
- ticket_no: vejeseddelens nummer (bilagsnr., vejenr., løbenr., Wiegeschein-Nr., Lieferschein-Nr.), ellers "".
- date: datoen som ÅÅÅÅ-MM-DD (tysk/nordisk datoformat DD.MM.ÅÅÅÅ skal omskrives), ellers "".
- material: varen/materialet som det står (fx "Stabilgrus 0-32", "Bundsand", "Schotter 0/32", "Bergkross"), ellers "".
- site: stedet/firmaet, der har vejet (grusgrav, værk), ellers "".
- plate: nummerplade, ellers "".
Svar KUN med JSON: {"net":tal|null,"gross":tal|null,"tare":tal|null,"unit":"kg"|"t","ticket_no":"…","date":"…","material":"…","site":"…","plate":"…","notes":"kort bemærkning på dansk, fx hvis billedet er utydeligt"}
Tal skrives med punktum som decimaltegn og uden tusindtalsseparator. Gæt aldrig: kan en vægt ikke læses sikkert, så sæt null og nævn det i notes.`;

const num = v => { if (v == null || v === '') return null; if (typeof v === 'number') return Number.isFinite(v) ? v : null; const s = String(v).trim().replace(/\s/g, ''); const n = parseFloat(/,\d{1,3}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')); return Number.isFinite(n) ? n : null; };
// gør alle vægte til ton (3 decimaler); kg-tal over 100 regnes om, selv hvis enheden mangler
export function cleanWeigh(d) {
  const unit = String(d?.unit || '').toLowerCase().startsWith('k') ? 'kg' : 't';
  const toT = v => { const n = unit === 'kg' && /^\s*\d{1,3}(\.\d{3})+\s*$/.test(String(v ?? '')) ? num(String(v).replace(/\./g, '')) : num(v); if (n == null || n < 0) return null; const t = unit === 'kg' || n >= 100 ? n / 1000 : n; return t > 0 && t < 100 ? Math.round(t * 1000) / 1000 : null; };
  let net = toT(d?.net); const gross = toT(d?.gross), tare = toT(d?.tare);
  if (net == null && gross != null && tare != null && gross > tare) net = Math.round((gross - tare) * 1000) / 1000;
  const s = (v, n) => String(v || '').trim().slice(0, n);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(s(d?.date, 10)) ? s(d?.date, 10) : '';
  return { net_tons: net, gross_tons: gross, tare_tons: tare, ticket_no: s(d?.ticket_no, 40), date, material: s(d?.material, 60), site: s(d?.site, 120), plate: s(d?.plate, 20), notes: s(d?.notes, 300) };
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
    const p = await f(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=company_id,active,role`, { headers: U }); me = p.ok ? (await p.json())?.[0] : null;
  } catch { return json({ error: 'auth' }, 502); }
  if (!user?.id || !me || me.active !== true || me.role === 'gaest') return json({ error: 'forbidden' }, 403);
  if (limited(user.id)) return json({ error: 'limit' }, 429);

  let body; try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const image = String(body?.image || '');
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) return json({ error: 'format' }, 415);
  if (image.length > MAX_B64) return json({ error: 'too large' }, 413);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await f('https://api.openai.com/v1/chat/completions', {
      method: 'POST', signal: ctl.signal, headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.OPENAI_VISION_MODEL || 'gpt-4o', temperature: 0, response_format: { type: 'json_object' }, max_tokens: 600, messages: [{ role: 'system', content: SYS }, { role: 'user', content: [{ type: 'text', text: 'Aflæs vejesedlen.' }, { type: 'image_url', image_url: { url: image } }] }] })
    });
    if (!r.ok) { console.error('openai-weigh', r.status, (await r.text()).slice(0, 300)); return json({ error: 'upstream', status: r.status }, 502); }
    const j = await r.json();
    let d; try { d = JSON.parse(j?.choices?.[0]?.message?.content || 'null'); } catch { d = null; }
    if (!d || typeof d !== 'object') return json({ error: 'upstream' }, 502);
    return json({ ok: true, ...cleanWeigh(d) });
  } catch (e) { console.error('weigh-read', e?.name || e); return json({ error: 'upstream' }, 502); } finally { clearTimeout(t); }
};
