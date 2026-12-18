import handler, { cleanWeigh, cleanDoc } from '../netlify/functions/weigh-read.mjs';
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : (bad++, console.log('FAIL', n)); };
t('kg → ton', cleanWeigh({ net: '18.420', unit: 'kg' }).net_tons === 18.42);
t('komma-ton', cleanWeigh({ net: '18,42', unit: 't' }).net_tons === 18.42);
t('brutto - tara', cleanWeigh({ gross: 34560, tare: 15140, unit: 'kg' }).net_tons === 19.42);
t('kg uden enhed', cleanWeigh({ net: 21300 }).net_tons === 21.3);
t('ulæselig', cleanWeigh({ net: null, unit: 'kg' }).net_tons === null);
t('dato', cleanWeigh({ date: '2026-12-18' }).date === '2026-12-18' && cleanWeigh({ date: '18/12' }).date === '');
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k', OPENAI_API_KEY: 'o' };
const mk = (body, tok = 't') => new Request('https://x/f', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify(body) });
const fetchOk = role => async (u) => {
  if (String(u).includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1' }));
  if (String(u).includes('/rest/v1/profiles')) return new Response(JSON.stringify([{ company_id: 'c1', active: true, role }]));
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ net: 18420, unit: 'kg', ticket_no: 'V-5512', material: 'Stabilgrus 0-32', site: 'Ølsted Grusgrav', notes: '' }) } }] }));
};
const img = 'data:image/jpeg;base64,/9j/4AAQ';
let r = await handler(mk({ image: img }), {}, { env, fetch: fetchOk('svend') }); let j = await r.json();
t('ok', r.status === 200 && j.net_tons === 18.42 && j.ticket_no === 'V-5512' && j.material === 'Stabilgrus 0-32');
r = await handler(mk({ image: img }), {}, { env, fetch: fetchOk('gaest') }); t('gæst afvist', r.status === 403);
r = await handler(mk({ image: 'http://evil' }), {}, { env, fetch: fetchOk('admin') }); t('format', r.status === 415);
r = await handler(new Request('https://x/f', { method: 'POST', body: '{}' }), {}, { env, fetch: fetchOk('admin') }); t('uden token', r.status === 401);
// transportdokumenter: tur fra WhatsApp-tekst og CMR-foto
t('cleanDoc', cleanDoc({ ref: ' NTG-1 ', kg: '12.000', date: '18.12.2026' }).ref === 'NTG-1' && cleanDoc({ kg: '12.000' }).kg === 12000 && cleanDoc({ date: '18.12.2026' }).date === '');
let sent = null; const fetchDoc = async (u, o) => { if (String(u).includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u2' })); if (String(u).includes('/rest/v1/profiles')) return new Response(JSON.stringify([{ company_id: 'c1', active: true, role: 'svend' }])); sent = JSON.parse(o.body); return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ ref: 'NTG-902', from: 'DSV Hedehusene', to: 'Bilka Kolding', time: '07-09', kg: 12000 }) } }] })); };
r = await handler(mk({ kind: 'tur', text: 'Hent DSV Hedehusene 07-09, lever Bilka Kolding' }), {}, { env, fetch: fetchDoc }); j = await r.json();
t('tur tekst', r.status === 200 && j.doc && j.doc.to === 'Bilka Kolding' && j.doc.kg === 12000 && /Turbesked/.test(sent.messages[1].content[0].text) && /transportdokument/.test(sent.messages[0].content));
r = await handler(mk({ kind: 'cmr' }), {}, { env, fetch: fetchDoc }); t('cmr kræver billede', r.status === 415);
r = await handler(mk({ kind: 'cmr', image: img }), {}, { env, fetch: fetchDoc }); j = await r.json(); t('cmr foto', r.status === 200 && j.doc.ref === 'NTG-902' && sent.messages[1].content[1].type === 'image_url');
console.log(ok + ' ok, ' + bad + ' fejl');
