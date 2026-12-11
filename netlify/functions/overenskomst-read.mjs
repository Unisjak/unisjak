// Netlify Function: overenskomst-read (foreslår lønposter ud fra teksten i en overenskomst – brugeren godkender hver linje)
// POST JSON { text: "…" }  (teksten er læst i appen og gemmes ikke her)
// Svar: { ok:true, items:[{ label, kind:'pct'|'kr_t', value, quote, page }], notes }
// Kun admin og projektchef. Miljø: OPENAI_API_KEY, OPENAI_TEXT_MODEL (valgfri – standard gpt-4o), SUPABASE_URL, SUPABASE_ANON_KEY
import { json } from './_lib/crm-auth.mjs';

const hits = new Map();
function limited(uid, max = 30) {
  const now = Date.now(), arr = (hits.get(uid) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(uid, arr); return true; }
  arr.push(now); hits.set(uid, arr); return false;
}
const SYS = `Du læser teksten fra en dansk overenskomst (fx Dansk Industri eller 3F Byggeri). Find de satser, som ARBEJDSGIVEREN betaler oven i timelønnen: pension (arbejdsgiverandel), feriepenge/ferietillæg, særlig feriegodtgørelse, feriefridage, ATP, barselsfond/barselsudligning, uddannelsesfond/kompetencefond, forsikringer, og lignende.
For hver sats svar:
- label: kort navn på dansk.
- kind: "pct" hvis satsen er procent af lønnen, "kr_t" hvis den er kroner pr. time.
- value: tallet (decimaltegn er punktum).
- quote: de nøjagtige få ord fra teksten, hvor satsen står (højst 160 tegn).
- page: sidetallet fra [side N]-markeringen, hvis du kan se det, ellers "".
Medtag IKKE AM-bidrag eller A-skat (det betaler medarbejderen). Medtag IKKE selve timelønnen.
Svar KUN med JSON: {"items":[{"label":"…","kind":"pct","value":tal,"quote":"…","page":"…"}],"notes":"kort bemærkning på dansk, fx hvis satser varierer efter alder eller tidspunkt"}
Regler: Gæt aldrig. Står en sats ikke tydeligt i teksten, så udelad den og skriv det i notes.`;

const num = v => { const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v; return Number.isFinite(n) ? n : null; };
export function cleanPosts(list) {
  const out = [];
  for (const m of Array.isArray(list) ? list.slice(0, 40) : []) {
    if (!m || typeof m !== 'object') continue;
    const label = String(m.label || '').trim().slice(0, 60); if (!label) continue;
    if (/\bam[- ]?bidrag\b|a-?skat/i.test(label)) continue;
    const value = num(m.value); if (value == null || !(value > 0) || value > 1000) continue;
    const kind = m.kind === 'kr_t' ? 'kr_t' : 'pct';
    if (kind === 'pct' && value > 100) continue;
    out.push({ label, kind, value: Math.round(value * 1000) / 1000, quote: String(m.quote || '').trim().slice(0, 160), page: String(m.page || '').replace(/[^0-9]/g, '').slice(0, 4) });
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
  if (!user?.id || !me || me.active !== true || !['admin', 'projektchef'].includes(me.role)) return json({ error: 'forbidden' }, 403);
  if (limited(user.id)) return json({ error: 'limit' }, 429);
  let body; try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const text = String(body?.text || '');
  if (text.replace(/\s/g, '').length < 200) return json({ error: 'format' }, 415);
  if (text.length > 70000) return json({ error: 'too large' }, 413);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 28000);
  try {
    const r = await f('https://api.openai.com/v1/chat/completions', {
      method: 'POST', signal: ctl.signal, headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.OPENAI_TEXT_MODEL || 'gpt-4o', temperature: 0, response_format: { type: 'json_object' }, max_tokens: 2000, messages: [{ role: 'system', content: SYS }, { role: 'user', content: text }] })
    });
    if (!r.ok) { console.error('openai-ok', r.status, (await r.text()).slice(0, 300)); return json({ error: 'upstream', status: r.status }, 502); }
    const j = await r.json();
    let d; try { d = JSON.parse(j?.choices?.[0]?.message?.content || 'null'); } catch { d = null; }
    if (!d || typeof d !== 'object') return json({ error: 'upstream' }, 502);
    return json({ ok: true, items: cleanPosts(d.items), notes: String(d.notes || '').slice(0, 400) });
  } catch (e) { console.error('overenskomst-read', e?.name || e); return json({ error: 'upstream' }, 502); } finally { clearTimeout(t); }
};
