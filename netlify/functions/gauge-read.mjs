// Netlify Function: gauge-read  (læser displayet på en isotopmåler – fx Troxler/InstroTek Xplorer 2 – fra 1-4 fotos)
// POST JSON { images: ["<base64 jpeg>" | "data:image/jpeg;base64,…", …] }   (1-4 billeder, hver maks. ca. 2 MB)
// Svar: { ok:true, values:{ wd, max_pct, voids_pct, moist, dd, moist_pct, pr_pct }, seen:[…], low:[felter AI var usikker på] }
//   Tal der ikke kunne læses er null. Appen kontrollerer regnestykkerne og lader brugeren rette alt, inden noget gemmes.
// Miljø (Netlify → Site configuration → Environment variables):
//   OPENAI_API_KEY        (påkrævet – samme nøgle som til stemme)
//   OPENAI_VISION_MODEL   (valgfri – standard gpt-4o)
//   SUPABASE_URL, SUPABASE_ANON_KEY  (findes allerede)
import { json } from './_lib/crm-auth.mjs';

const MAX_IMG = 2.5 * 1024 * 1024;   // base64-tegn ≈ 1,33 × bytes; Netlify tillader ca. 6 MB i alt
const hits = new Map();
function limited(uid, max = 150) {
  const now = Date.now(), arr = (hits.get(uid) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(uid, arr); return true; }
  arr.push(now); hits.set(uid, arr); return false;
}
const FIELDS = ['wd', 'max_pct', 'voids_pct', 'moist', 'dd', 'moist_pct', 'pr_pct'];
const LIMITS = { wd: [500, 3500], max_pct: [30, 130], voids_pct: [0, 70], moist: [0, 900], dd: [500, 3500], moist_pct: [0, 80], pr_pct: [30, 130] };

const SYS = `Du aflæser displayet på en isotopmåler til komprimeringskontrol (InstroTek Xplorer 2 / 3500). Displayet er et grønt LCD med prikskrift, ofte fotograferet skråt, drejet eller med genskin. Der er to skærmbilleder:
1) Densitet-skærm: "WD: 1786 KG/M3", "%MAX: 84.6", "%Voids: 15.4" (WD = våd massefylde i kg/m3).
2) Fugt-skærm: "Moist: 101 KG/M3", "DD: 1685 KG/M3", "%MOIST: 6.0", "%PR: 93.6" (DD = tør massefylde; %PR = procent af Proctor).
Svar KUN med JSON: {"screens":[{"type":"density"|"moisture"|"other","wd":tal|null,"max_pct":tal|null,"voids_pct":tal|null,"moist":tal|null,"dd":tal|null,"moist_pct":tal|null,"pr_pct":tal|null,"low":["feltnavne du er usikker på"]}]}. Én post pr. foto, i samme rækkefølge som billederne.
Regler: Aflæs kun det, der faktisk står på displayet. Decimaltegn er punktum. Gæt aldrig: kan et tal ikke læses sikkert, er det null og feltet står i "low". Felter der ikke hører til skærmen, er null. Forveksl ikke 0/8/6 eller 1/7 – kig på hvert ciffer. Hvis billedet ikke viser et display, er type "other" og alle tal null.`;

const num = v => { const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v; return Number.isFinite(n) ? Math.round(n * 10) / 10 : null; };

export function mergeScreens(screens) {
  const values = {}, low = new Set(), seen = [];
  FIELDS.forEach(k => { values[k] = null; });
  for (const s of Array.isArray(screens) ? screens : []) {
    if (!s || typeof s !== 'object') continue;
    seen.push(['density', 'moisture'].includes(s.type) ? s.type : 'other');
    const lw = new Set((Array.isArray(s.low) ? s.low : []).map(String));
    for (const k of FIELDS) {
      const n = num(s[k]); if (n == null) continue;
      const [lo, hi] = LIMITS[k]; if (n < lo || n > hi) { low.add(k); continue; }   // urimelig værdi: hellere tom end forkert
      if (values[k] == null) values[k] = n;
      if (lw.has(k)) low.add(k);
    }
  }
  return { values, seen, low: [...low] };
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

  let body; try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const imgs = (Array.isArray(body?.images) ? body.images : []).slice(0, 4).map(s => String(s || '')).filter(Boolean);
  if (!imgs.length) return json({ error: 'empty' }, 400);
  const urls = [];
  for (const s of imgs) {
    const b64 = s.replace(/^data:image\/(jpeg|jpg|png|webp);base64,/i, '');
    if (!/^[A-Za-z0-9+/=\s]+$/.test(b64) || b64.length < 500) return json({ error: 'format' }, 415);
    if (b64.length > MAX_IMG * 1.4) return json({ error: 'too large' }, 413);
    urls.push('data:image/jpeg;base64,' + b64.replace(/\s+/g, ''));
  }
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 22000);
  try {
    const r = await f('https://api.openai.com/v1/chat/completions', {
      method: 'POST', signal: ctl.signal, headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OPENAI_VISION_MODEL || 'gpt-4o', temperature: 0, response_format: { type: 'json_object' }, max_tokens: 500,
        messages: [{ role: 'system', content: SYS }, { role: 'user', content: [{ type: 'text', text: `Aflæs ${urls.length === 1 ? 'dette billede' : 'disse ' + urls.length + ' billeder'}.` }, ...urls.map(u => ({ type: 'image_url', image_url: { url: u, detail: 'high' } }))] }]
      })
    });
    if (!r.ok) { console.error('openai-vision', r.status, (await r.text()).slice(0, 300)); return json({ error: 'upstream', status: r.status }, 502); }
    const j = await r.json();
    let d = null; try { d = JSON.parse(j?.choices?.[0]?.message?.content || 'null'); } catch { /* ignore */ }
    if (!d || !Array.isArray(d.screens)) return json({ error: 'unreadable' }, 422);
    return json({ ok: true, ...mergeScreens(d.screens) });
  } catch (e) { console.error('gauge-read', e?.name || e); return json({ error: e?.name === 'AbortError' ? 'timeout' : 'upstream' }, 502); } finally { clearTimeout(t); }
};
