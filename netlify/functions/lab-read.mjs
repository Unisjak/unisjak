// Netlify Function: lab-read  (læser et laboratorieskema – Proctor-forsøg – og foreslår materialer + tal)
// POST JSON { path: "<virksomhedens-id>/<fil>.pdf|jpg|png|webp" }   – filen ligger i den private bucket "lab-files"
// Svar: { ok:true, materials:[{ name, sample, proctor:"Standard"|"Modificeret"|"", dmax (Mg/m3)|null, wopt (%)|null, low:[felter AI var usikker på] }], notes }
//   Intet gemmes her: appen viser forslagene, og brugeren retter og godkender, inden de bruges.
// Miljø: OPENAI_API_KEY (påkrævet), OPENAI_VISION_MODEL (valgfri – standard gpt-4o), SUPABASE_URL, SUPABASE_ANON_KEY
import { json } from './_lib/crm-auth.mjs';

const MAX_FILE = 12 * 1024 * 1024;
const hits = new Map();
function limited(uid, max = 40) {
  const now = Date.now(), arr = (hits.get(uid) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(uid, arr); return true; }
  arr.push(now); hits.set(uid, arr); return false;
}
const SYS = `Du læser et laboratorieskema fra et geoteknisk laboratorium med Proctor-forsøg (komprimering) på jord- og bundsikringsmaterialer. Find hvert materiale/prøve i skemaet og aflæs:
- name: materialets navn som det står (fx "Stabilgrus 0/32", "Bundsand", "Råjord", "Sandfyld").
- sample: prøvenummer/boringsnummer/mærkning hvis angivet.
- proctor: "Standard" (Standard Proctor/indstampning) eller "Modificeret" (Modificeret Proctor) – ellers "".
- dmax: største tørdensitet (ρd,max / γd,max / "max. tørdensitet") omregnet til Mg/m3 (1 Mg/m3 = 1 g/cm3 = 1000 kg/m3). Brug den korrigerede værdi hvis både korrigeret og ukorrigeret findes.
- wopt: optimalt vandindhold (w,opt) i procent.
Svar KUN med JSON: {"materials":[{"name":"…","sample":"…"|null,"proctor":"Standard"|"Modificeret"|"","dmax":tal|null,"wopt":tal|null,"low":["feltnavne du er usikker på"]}],"notes":"kort bemærkning på dansk, fx hvis skemaet ikke ligner et Proctor-skema"}.
Regler: Gæt aldrig. Kan et tal ikke læses sikkert, er det null og feltet står i "low". Decimaltegn er punktum. Medtag kun materialer, der faktisk er med i skemaet.`;

const num = v => { const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v; return Number.isFinite(n) ? n : null; };
export function cleanMaterials(list) {
  const out = [];
  for (const m of Array.isArray(list) ? list.slice(0, 30) : []) {
    if (!m || typeof m !== 'object') continue;
    const name = String(m.name || '').trim().slice(0, 40); if (!name) continue;
    const low = new Set((Array.isArray(m.low) ? m.low : []).map(String));
    let dmax = num(m.dmax), wopt = num(m.wopt);
    if (dmax != null && dmax >= 500 && dmax <= 3500) dmax = dmax / 1000;   // kg/m3 uden omregning
    if (dmax != null && (dmax < 0.5 || dmax > 3.5)) { dmax = null; low.add('dmax'); }
    if (wopt != null && (wopt < 0 || wopt > 60)) { wopt = null; low.add('wopt'); }
    out.push({ name, sample: m.sample ? String(m.sample).slice(0, 40) : '', proctor: m.proctor === 'Standard' || m.proctor === 'Modificeret' ? m.proctor : '', dmax: dmax != null ? Math.round(dmax * 1000) / 1000 : null, wopt: wopt != null ? Math.round(wopt * 10) / 10 : null, low: [...low].filter(k => ['dmax', 'wopt', 'proctor', 'name'].includes(k)) });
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
    const p = await f(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=company_id,active,role,features`, { headers: U }); me = p.ok ? (await p.json())?.[0] : null;
  } catch { return json({ error: 'auth' }, 502); }
  if (!user?.id || !me || me.active !== true || me.role === 'gaest') return json({ error: 'forbidden' }, 403);
  if (!(me.role === 'admin' || me.features?.compact === true)) return json({ error: 'forbidden' }, 403);
  if (limited(user.id)) return json({ error: 'limit' }, 429);

  let body; try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const path = String(body?.path || '');
  if (!path.startsWith(me.company_id + '/') || path.includes('..') || !/\.(pdf|jpe?g|png|webp)$/i.test(path)) return json({ error: 'path' }, 400);
  let buf, mime;
  try {
    const r = await f(`${base}/storage/v1/object/lab-files/${path.split('/').map(encodeURIComponent).join('/')}`, { headers: U });   // brugerens egen token: lagerreglerne gælder
    if (!r.ok) return json({ error: 'file' }, r.status === 404 || r.status === 400 ? 404 : 502);
    buf = Buffer.from(await r.arrayBuffer());
  } catch { return json({ error: 'file' }, 502); }
  if (buf.length > MAX_FILE) return json({ error: 'too large' }, 413);
  if (buf.length < 200) return json({ error: 'format' }, 415);
  const ext = path.split('.').pop().toLowerCase();
  mime = ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  const data = `data:${mime};base64,${buf.toString('base64')}`;
  const part = mime === 'application/pdf' ? { type: 'file', file: { filename: 'skema.pdf', file_data: data } } : { type: 'image_url', image_url: { url: data } };
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await f('https://api.openai.com/v1/chat/completions', {
      method: 'POST', signal: ctl.signal, headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.OPENAI_VISION_MODEL || 'gpt-4o', temperature: 0, response_format: { type: 'json_object' }, max_tokens: 1500, messages: [{ role: 'system', content: SYS }, { role: 'user', content: [{ type: 'text', text: 'Læs dette laboratorieskema.' }, part] }] })
    });
    if (!r.ok) { console.error('openai-lab', r.status, (await r.text()).slice(0, 300)); return json({ error: 'upstream', status: r.status }, 502); }
    const j = await r.json();
    let d = null; try { d = JSON.parse(j?.choices?.[0]?.message?.content || 'null'); } catch { /* ignore */ }
    if (!d || !Array.isArray(d.materials)) return json({ error: 'unreadable' }, 422);
    return json({ ok: true, materials: cleanMaterials(d.materials), notes: String(d.notes || '').slice(0, 300) });
  } catch (e) { console.error('lab-read', e?.name || e); return json({ error: e?.name === 'AbortError' ? 'timeout' : 'upstream' }, 502); } finally { clearTimeout(t); }
};
