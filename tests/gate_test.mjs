import handler from '../netlify/functions/gate.mjs';
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : (bad++, console.log('FAIL', n)); };
const TOK = 'a'.repeat(32), env = { SUPABASE_URL: 'https://db', SUPABASE_SERVICE_ROLE_KEY: 's', VAPID_PRIVATE_KEY: 'v', OPENAI_API_KEY: 'o' };
const SIG = 'data:image/png;base64,' + 'A'.repeat(400);
let closed = null, posted = null, patched = null, pushed = [], signedBefore = false, ip = 1, aiCalls = 0, trSaved = null;
const f = async (u, o = {}) => { u = String(u);
  if (u.includes('openai') && o.body.includes('vejeseddel')) return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ plate: 'wx 12345', carrier: 'Birn', material: 'Sand', net: '18.420', unit: 'kg', ticket_no: 'V-1' }) } }] }));
  if (u.includes('openai')) { aiCalls++; return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ note: 'Maks. 20 km/h', p: { '22222222-2222-2222-2222-222222222222': { name: 'Piasek', note: '' } } }) } }] })); }
  if (u.includes('/site_gates?') && o.method === 'PATCH') { trSaved = JSON.parse(o.body); return new Response(''); }
  if (u.includes('/site_gates?')) return new Response(JSON.stringify(u.includes(TOK) ? [{ project_id: 'P1', company_id: 'C1', note: 'Max 20 km/t', contact_phone: '+4512345678', validity_days: 180, members: ['11111111-1111-1111-1111-111111111111'], speed_kmh: 15, ppe: ['vest3'], tr: trSaved ? trSaved.tr : null }] : []));
  if (u.includes('/projects?')) return new Response(JSON.stringify([{ name: 'E45 Etape 2', status: 'aktiv', address: 'Kolding' }]));
  if (u.includes('/site_points?')) return new Response(JSON.stringify([{ id: '22222222-2222-2222-2222-222222222222', kind: 'aflaes', name: 'Sand', station: '12.450', lat: 55.5, lng: 9.4, photo_path: 'C1/P1/x.jpg', sort: 0 }]));
  if (u.includes('/companies?')) return new Response(JSON.stringify([{ name: 'Munck' }]));
  if (u.includes('/site_checkins?') && (!o.method || o.method === 'GET')) return new Response(JSON.stringify(signedBefore ? [{ id: 'x' }] : []));
  if (u.endsWith('/site_checkins') && o.method === 'POST') { posted = JSON.parse(o.body); return new Response(JSON.stringify([{ id: '33333333-3333-3333-3333-333333333333', secret: 'b'.repeat(32) }])); }
  if (u.includes('/site_checkins?') && o.method === 'PATCH' && u.includes('status=eq.ankommet&arrived_at')) { closed = u; return new Response(''); }
  if (u.includes('/site_checkins?') && o.method === 'PATCH') { patched = u; return new Response(JSON.stringify([{ arrived_at: new Date(Date.now() - 25 * 60000).toISOString(), done_at: new Date().toISOString() }])); }
  if (u.includes('/site_checkins?') && o.method === 'DELETE') return new Response('');
  if (u.includes('/profiles?')) return new Response(JSON.stringify([{ id: '11111111-1111-1111-1111-111111111111' }]));
  if (u.includes('/push_subscriptions?')) return new Response(JSON.stringify([{ id: 's1', endpoint: 'e' }]));
  return new Response('[]'); };
const send = async (s, p) => { pushed.push(p); return { ok: true }; };
const call = async body => { const r = await handler(new Request('https://x/f', { method: 'POST', headers: { 'cf-connecting-ip': '1.1.1.' + (ip++) }, body: JSON.stringify(body) }), {}, { env, fetch: f, send }); return { s: r.status, j: await r.json() }; };
let r = await call({ action: 'info', t: TOK });
t('info', r.s === 200 && r.j.site === 'E45 Etape 2' && r.j.points[0].station === '12.450' && /site-photos\/C1\/P1\/x\.jpg$/.test(r.j.points[0].photo) && r.j.signed === false && r.j.note === 'Max 20 km/t');
t('sikkerhed', r.j.speed === 15 && r.j.ppe.join() === 'vest3' && aiCalls === 0);
r = await call({ action: 'info', t: TOK, lang: 'pl' }); await new Promise(x => setTimeout(x, 10));
t('oversat', r.j.note === 'Maks. 20 km/h' && r.j.points[0].name === 'Piasek' && r.j.points[0].station === '12.450' && aiCalls === 1 && trSaved && trSaved.tr.pl.h);
r = await call({ action: 'info', t: TOK, lang: 'pl' }); t('cache', r.j.note === 'Maks. 20 km/h' && aiCalls === 1);
r = await call({ action: 'info', t: 'b'.repeat(32) }); t('ukendt', r.s === 404);
r = await call({ action: 'info', t: 'nope' }); t('format', r.s === 400);
r = await call({ action: 'checkin', t: TOK, name: 'Carl', phone: '+45 20 30 40 50', plate: 'ab12345' }); t('kræver underskrift', r.s === 400 && r.j.error === 'signature');
r = await call({ action: 'checkin', t: TOK, name: 'Carl', phone: '+45 20 30 40 50', plate: 'ab12345', carrier: 'Birn', cargo: 'Sand', lang: 'pl', point_id: '22222222-2222-2222-2222-222222222222', signature: SIG });
t('checkin', r.s === 200 && r.j.secret && posted.plate === 'AB12345' && posted.phone === '+4520304050' && posted.signature === SIG && posted.safety_until && posted.lang === 'pl' && posted.point_id);
t('besked til sjakbajs', pushed.length === 1 && /AB12345/.test(pushed[0].title) && /12\.450/.test(pushed[0].body));
signedBefore = true; r = await call({ action: 'checkin', t: TOK, name: 'Carl', phone: '20304050', plate: 'AB12345' }); t('gyldig kvittering genbruges', r.s === 200 && !posted.signature && r.j.signed_now === false);
r = await call({ action: 'checkin', t: TOK, name: 'Carl', phone: '20304050', plate: 'AB', point_id: '99999999-9999-9999-9999-999999999999' }); t('fremmed punkt ignoreres', r.s === 200 && posted.point_id === null);
r = await call({ action: 'done', t: TOK, id: '33333333-3333-3333-3333-333333333333', secret: 'b'.repeat(32) }); t('læsset af', r.s === 200 && r.j.minutes === 25 && /secret=eq\.b{32}/.test(patched));
r = await call({ action: 'done', t: TOK, id: 'x', secret: 'y' }); t('done input', r.s === 400);
r = await call({ action: 'scan', t: TOK, image: 'data:image/jpeg;base64,/9j/4AAQ' }); t('scan', r.s === 200 && r.j.plate === 'WX12345' && r.j.tons === 18.42 && r.j.material === 'Sand');
r = await call({ action: 'scan', t: TOK, image: 'http://x' }); t('scan format', r.s === 415);
r = await call({ action: 'checkin', t: TOK, name: 'Carl', phone: '20304050', plate: 'AB', dir: 'hent', cargo: 'Jord' }); t('henter + forrige lukkes', r.s === 200 && posted.cargo === 'Henter: Jord' && /phone=eq\.20304050/.test(closed));
console.log(ok + ' ok, ' + bad + ' fejl');
