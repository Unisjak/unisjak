// Netlify Function: cal  (privat kalenderlink: /kalender/<token>.ics)
// Henter brugerens begivenheder via databasefunktionen cal_feed (kun service-nøglen må kalde den) og svarer som .ics.
// Miljø: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
import { buildIcs } from './_lib/ics.mjs';

const plain = (body, status) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
const hits = new Map();
function limited(ip, max = 120) {
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(ip, arr); return true; }
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 2000) hits.clear();
  return false;
}
export default async (req, _ctx, deps = {}) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return plain('method', 405);
  const env = deps.env || process.env, f = deps.fetch || fetch;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return plain('not configured', 500);
  const url = new URL(req.url);
  const raw = url.searchParams.get('t') || url.pathname.split('/').pop() || '';
  const token = raw.replace(/\.ics$/i, '');
  if (!/^[0-9a-f]{64}$/.test(token)) return plain('Ikke fundet', 404);
  const ip = (req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'x';
  if (limited(ip)) return plain('For mange forespørgsler', 429);
  let feed;
  try {
    const r = await f(env.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/cal_feed', {
      method: 'POST', headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token }) });
    if (!r.ok) { console.error('cal_feed', r.status); return plain('Fejl', 502); }
    feed = await r.json();
  } catch (e) { console.error('cal', e && e.message); return plain('Fejl', 502); }
  if (!feed) return plain('Ikke fundet', 404);
  const body = buildIcs(feed.name, feed.events);
  return new Response(req.method === 'HEAD' ? null : body, { status: 200, headers: {
    'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="unisjak.ics"', 'Cache-Control': 'private, max-age=300', 'X-Robots-Tag': 'noindex' } });
};
