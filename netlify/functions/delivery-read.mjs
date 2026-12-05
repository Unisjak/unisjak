// Netlify Function: delivery-read  (læser en følgeseddel/faktura og foreslår materialelinjer – uden priser)
// POST JSON { image: "data:image/jpeg;base64,..." }   (billedet er komprimeret i appen og gemmes ikke her)
// Svar: { ok:true, supplier, items:[{ item_no, name, qty, unit }], notes }
//   Intet gemmes: appen viser linjerne, brugeren fjerner det, der ikke blev brugt, og gemmer.
// Miljø: OPENAI_API_KEY (påkrævet), OPENAI_VISION_MODEL (valgfri – standard gpt-4o), SUPABASE_URL, SUPABASE_ANON_KEY
import { json } from './_lib/crm-auth.mjs';

const MAX_B64 = 5.5 * 1024 * 1024;
const hits = new Map();
function limited(uid, max = 60) {
  const now = Date.now(), arr = (hits.get(uid) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(uid, arr); return true; }
  arr.push(now); hits.set(uid, arr); return false;
}
const SYS = `Du læser en dansk følgeseddel, leveringsseddel eller faktura fra en leverandør af byggematerialer. Find hver varelinje og aflæs:
- item_no: varenummer/artikelnummer hvis det står der, ellers "".
- name: varens navn/beskrivelse som den står (fx "Trykimprægneret 45x95 mm", "PP-rør 110 mm", "Bøjning 45° 110").
- qty: antal som tal (decimaltegn er punktum).
- unit: enheden som den står (stk, m, lbm, kg, l, pk, rl, sæk, palle, m2, m3). Står den ikke, så "stk".
Ignorer priser, beløb, moms, rabatter, fragt og gebyrer – de skal ikke med. Ignorer linjer uden antal.
Svar KUN med JSON: {"supplier":"leverandørens navn"|"","items":[{"item_no":"…","name":"…","qty":tal,"unit":"…"}],"notes":"kort bemærkning på dansk, fx hvis billedet er utydeligt"}
Regler: Gæt aldrig. Kan et antal ikke læses sikkert, så udelad linjen og nævn det i notes.`;

const num = v => { const n = typeof v === 'string' ? parseFloat(v.replace(/\./g, '').replace(',', '.')) : v; return Number.isFinite(n) ? n : null; };
const UNITS = new Set(['stk', 'm', 'lbm', 'kg', 'l', 'pk', 'rl', 'sæk', 'palle', 'm2', 'm3', 'sæt', 'ds', 'tons']);
export function cleanItems(list) {
  const out = [];
  for (const m of Array.isArray(list) ? list.slice(0, 80) : []) {
    if (!m || typeof m !== 'object') continue;
    const name = String(m.name || '').trim().slice(0, 120); if (!name) continue;
    let qty = typeof m.qty === 'number' ? m.qty : num(m.qty);
    if (qty == null || !(qty > 0) || qty >= 1000000) continue;
    let unit = String(m.unit || 'stk').trim().toLowerCase().replace(/\.$/, '').slice(0, 12) || 'stk';
    if (unit === 'meter') unit = 'm'; if (unit === 'liter') unit = 'l'; if (unit === 'pakke') unit = 'pk'; if (unit === 'rulle') unit = 'rl';
    if (!UNITS.has(unit) && unit.length > 8) unit = 'stk';
    out.push({ item_no: String(m.item_no || '').trim().slice(0, 40), name, qty: Math.round(qty * 1000) / 1000, unit });
  }
  return out;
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
      body: JSON.stringify({ model: env.OPENAI_VISION_MODEL || 'gpt-4o', temperature: 0, response_format: { type: 'json_object' }, max_tokens: 2500, messages: [{ role: 'system', content: SYS }, { role: 'user', content: [{ type: 'text', text: 'Aflæs varelinjerne på følgesedlen.' }, { type: 'image_url', image_url: { url: image } }] }] })
    });
    if (!r.ok) { console.error('openai-delivery', r.status, (await r.text()).slice(0, 300)); return json({ error: 'upstream', status: r.status }, 502); }
    const j = await r.json();
    let d; try { d = JSON.parse(j?.choices?.[0]?.message?.content || 'null'); } catch { d = null; }
    if (!d || typeof d !== 'object') return json({ error: 'upstream' }, 502);
    return json({ ok: true, supplier: String(d.supplier || '').trim().slice(0, 80), items: cleanItems(d.items), notes: String(d.notes || '').slice(0, 300) });
  } catch (e) { console.error('delivery-read', e?.name || e); return json({ error: 'upstream' }, 502); } finally { clearTimeout(t); }
};
