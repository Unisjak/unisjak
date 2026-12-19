// Netlify Function: gate  (offentlig – chaufføren ved byggepladsens QR-kode har intet login)
// POST { action:'info',    t, phone? }                       → pladsens navn, regler, aflæsningssteder (meterstation, pin, foto), om kvittering allerede er gyldig
// POST { action:'checkin', t, name, phone, plate, carrier?, cargo?, lang?, point_id?, signature? } → { id, secret }  + besked til pladsen
// POST { action:'done',    t, id, secret }                   → "læsset af" (ventetiden er dokumenteret)
// Sikkerhed: kun via pladsens hemmelige token (QR-koden), hastighedsbegrænset pr. IP, service-nøgle kun her. Persondata slettes efter 12 måneder.
import { json, UUID } from './_lib/crm-auth.mjs';
import { sendPush } from './_lib/webpush.mjs';

const hits = new Map();
export function limited(key, max = 40, win = 600_000) {
  const now = Date.now(), arr = (hits.get(key) || []).filter(t => now - t < win);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr); if (hits.size > 5000) hits.clear(); return false;
}
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const phoneN = s => clean(s, 30).replace(/[^\d+]/g, '').slice(0, 20);
const TOK = /^[0-9a-f]{32}$/;
const ll = (a, n) => (Array.isArray(a) ? a : []).filter(p => Array.isArray(p) && p.length === 2 && Number.isFinite(+p[0]) && Number.isFinite(+p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180).slice(0, n).map(p => [+(+p[0]).toFixed(6), +(+p[1]).toFixed(6)]);
const LANGS = ['da', 'en', 'de', 'pl', 'lt', 'ro', 'uk', 'sv', 'nb'];

export default async (req, _ctx, deps = {}) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = deps.env || process.env, f = deps.fetch || fetch, send = deps.send || sendPush;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'x';
  let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const t = String(b?.t || ''); if (!TOK.test(t)) return json({ error: 'token' }, 400);
  if (limited(ip + ':' + (b.action === 'info' ? 'i' : 'w'), b.action === 'info' ? 120 : 30)) return json({ error: 'limit' }, 429);
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const S = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  const get = async p => { const r = await f(`${base}/rest/v1/${p}`, { headers: S }); if (!r.ok) throw new Error('GET ' + r.status); return r.json(); };
  try {
    const g = (await get(`site_gates?token=eq.${t}&active=is.true&select=project_id,company_id,note,contact_phone,validity_days,members`))[0];
    if (!g) return json({ error: 'unknown' }, 404);
    const [p] = await get(`projects?id=eq.${g.project_id}&select=name,status,address`);
    if (!p || p.status === 'afsluttet') return json({ error: 'closed' }, 410);
    const pts = await get(`site_points?project_id=eq.${g.project_id}&active=is.true&select=id,kind,name,station,lat,lng,photo_path,note,via,route,sort&order=sort.asc,name.asc&limit=50`);
    const photo = x => x.photo_path ? `${base}/storage/v1/object/public/site-photos/${x.photo_path.split('/').map(encodeURIComponent).join('/')}` : null;
    const validFor = async ph => { if (!ph) return false; const r = await get(`site_checkins?project_id=eq.${g.project_id}&phone=eq.${encodeURIComponent(ph)}&safety_until=gt.${new Date().toISOString()}&select=id&limit=1`); return r.length > 0; };

    if (b.action === 'info') {
      const [co] = await get(`companies?id=eq.${g.company_id}&select=name`);
      return json({ ok: true, site: clean(p.name, 120), address: clean(p.address, 160), company: clean(co?.name, 120), note: g.note || '', phone: g.contact_phone || '',
        points: pts.map(x => ({ id: x.id, kind: x.kind, name: x.name, station: x.station || '', lat: x.lat, lng: x.lng, note: x.note || '', photo: photo(x), via: ll(x.via, 3), route: ll(x.route, 500) })),
        signed: await validFor(phoneN(b.phone)) });
    }
    if (b.action === 'checkin') {
      const name = clean(b.name, 80), ph = phoneN(b.phone), plate = clean(b.plate, 20).toUpperCase();
      if (!name || ph.length < 6 || !plate) return json({ error: 'input' }, 400);
      const pid = UUID.test(String(b.point_id || '')) && pts.some(x => x.id === b.point_id) ? b.point_id : null;
      const already = await validFor(ph), sig = String(b.signature || '');
      if (!already && !/^data:image\/png;base64,[A-Za-z0-9+/=]{200,90000}$/.test(sig)) return json({ error: 'signature' }, 400);
      const now = new Date();
      const row = { project_id: g.project_id, company_id: g.company_id, point_id: pid, driver_name: name, phone: ph, plate, carrier: clean(b.carrier, 80) || null, cargo: clean(b.cargo, 120) || null, lang: LANGS.includes(b.lang) ? b.lang : 'da' };
      if (!already) Object.assign(row, { signature: sig, signed_at: now.toISOString(), safety_until: new Date(now.getTime() + g.validity_days * 864e5).toISOString() });
      const r = await f(`${base}/rest/v1/site_checkins`, { method: 'POST', headers: { ...S, Prefer: 'return=representation' }, body: JSON.stringify(row) });
      if (!r.ok) return json({ error: 'save' }, 502);
      const [ins] = await r.json();
      // persondata ældre end 12 måneder slettes for pladsen (ingen login, så ingen anden oprydning)
      f(`${base}/rest/v1/site_checkins?company_id=eq.${g.company_id}&arrived_at=lt.${new Date(now.getTime() - 365 * 864e5).toISOString()}`, { method: 'DELETE', headers: S }).catch(() => {});
      // besked til pladsen: virksomhedens admins + de valgte (fx sjakbajs/formand)
      try {
        const pt = pts.find(x => x.id === pid);
        let ids = (g.members || []).filter(x => UUID.test(String(x)));
        if (!ids.length && env.VAPID_PRIVATE_KEY) ids = (await get(`profiles?company_id=eq.${g.company_id}&active=is.true&role=eq.admin&select=id`)).map(x => x.id);
        if (ids.length) ids = (await get(`profiles?id=in.(${ids.slice(0, 40).join(',')})&company_id=eq.${g.company_id}&active=is.true&select=id`)).map(x => x.id);
        if (ids.length && env.VAPID_PRIVATE_KEY) {
          const subs = await get(`push_subscriptions?user_id=in.(${ids.join(',')})&select=id,endpoint,p256dh,auth`);
          const payload = { title: 'Lastbil ankommet: ' + plate, body: [name, row.carrier, row.cargo, pt ? (pt.station ? 'st. ' + pt.station + ' – ' : '') + pt.name : ''].filter(Boolean).join(' · ').slice(0, 180), url: '/?open=sager', tag: 'gate-' + ins.id };
          await Promise.all(subs.map(s => send(s, payload, env, f).catch(() => null)));
        }
      } catch (e) { console.error('gate push', e.message); }
      return json({ ok: true, id: ins.id, secret: ins.secret, signed_now: !already });
    }
    if (b.action === 'done') {
      if (!UUID.test(String(b.id || '')) || !TOK.test(String(b.secret || ''))) return json({ error: 'input' }, 400);
      const r = await f(`${base}/rest/v1/site_checkins?id=eq.${b.id}&secret=eq.${b.secret}&project_id=eq.${g.project_id}&status=eq.ankommet`, { method: 'PATCH', headers: { ...S, Prefer: 'return=representation' }, body: JSON.stringify({ status: 'aflaesset', done_at: new Date().toISOString() }) });
      const rows = r.ok ? await r.json() : [];
      if (!rows.length) return json({ error: 'not found' }, 404);
      return json({ ok: true, minutes: Math.max(0, Math.round((Date.parse(rows[0].done_at) - Date.parse(rows[0].arrived_at)) / 60000)) });
    }
    return json({ error: 'action' }, 400);
  } catch (e) { console.error('gate', e.message); return json({ error: 'failed' }, 502); }
};
