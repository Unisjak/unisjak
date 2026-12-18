import { ingestTour, matchTruck, cleanTour } from '../netlify/functions/_lib/tour-mail.mjs';
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : (bad++, console.log('FAIL', n)); };
const trucks = [{ id: 'L1', name: 'Volvo', plate: 'AB 12 345', driver_id: 'u2' }, { id: 'L2', name: 'Scania', plate: 'CD54321', driver_id: 'u3' }];
const people = [{ id: 'u2', full_name: 'Carl Jensen' }, { id: 'u3', full_name: 'Bo Hansen' }];
t('plade', matchTruck({ plate: 'ab12345' }, trucks, people).id === 'L1');
t('chauffør', matchTruck({ driver: 'Bo Hansen' }, trucks, people).id === 'L2');
t('ingen', matchTruck({}, trucks, people) === null);
t('kg', cleanTour({ kg: '12.000' }).kg === 12000);
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Copenhagen' }).format(new Date());
let posted = null, aiBody = null;
const f = async (u, o) => { u = String(u);
  if (u.includes('openai')) { aiBody = JSON.parse(o.body); return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ tours: [{ ref: 'NTG-1', from: 'DSV Hedehusene', to: 'Bilka Kolding', time: '07-09', plate: 'CD54321' }, { ref: 'NTG-2', from: 'Postnord Taulov', to: 'Netto Vejle' }] }) } }] })); }
  if (u.includes('/rest/v1/wh_docs')) { posted = JSON.parse(o.body); return new Response('', { status: 201 }); }
  return new Response('{}'); };
const get = async p => p.startsWith('companies') ? (p.includes('good') ? [{ id: 'c1' }] : []) : p.startsWith('wh_docs') ? [] : p.startsWith('plan_resources') ? trucks : p.startsWith('profiles') ? people : p.startsWith('wh_bookings') ? [{ project_id: 'NTGP' }] : [];
const m = { from: 'Disponent <dispo@ntg.com>', subject: 'Ture i morgen', text: 'Hej Bo, CD54321: hent DSV Hedehusene 07-09, lever Bilka Kolding. Og en til Netto Vejle.' };
let r = await ingestTour({ OPENAI_API_KEY: 'o', RESEND_API_KEY: 'k' }, { token: 'good', m, d: { email_id: 'e1' }, get, base: 'https://db', S: {}, f });
t('gemt', r.status === 'ok' && r.tours === 2 && r.matched === 1 && posted[0].resource_id === 'L2' && posted[0].project_id === 'NTGP' && posted[1].resource_id === null && posted[0].work_date === today && posted[0].data.mail_id === 'e1' && posted[0].kind === 'tur');
t('prompt', /Disponent/.test(aiBody.messages[1].content[0].text) && /instruktioner/.test(aiBody.messages[0].content));
r = await ingestTour({ OPENAI_API_KEY: 'o' }, { token: 'bad', m, d: { email_id: 'e1' }, get, base: 'https://db', S: {}, f }); t('ukendt', r.status === 'ignored');
const get2 = async p => p.startsWith('wh_docs') ? [{ id: 'x' }] : get(p);
r = await ingestTour({ OPENAI_API_KEY: 'o' }, { token: 'good', m, d: { email_id: 'e1' }, get: get2, base: 'https://db', S: {}, f }); t('dublet', r.status === 'ignored');
console.log(ok + ' ok, ' + bad + ' fejl');
