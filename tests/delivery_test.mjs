import handler, { cleanItems } from '../netlify/functions/delivery-read.mjs';
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : (bad++, console.log('FAIL', n)); };
const c = cleanItems([{ item_no: ' 123 ', name: 'PP-rør 110', qty: '3,5', unit: 'meter' }, { name: 'Uden antal', qty: null }, { name: '', qty: 2 }, { name: 'Bøjning', qty: 4, unit: 'Stk.' }]);
t('rens', c.length === 2 && c[0].qty === 3.5 && c[0].unit === 'm' && c[1].unit === 'stk' && c[0].item_no === '123');
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k', OPENAI_API_KEY: 'o' };
const mk = (body, tok = 't') => new Request('https://x/f', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify(body) });
const fetchOk = role => async (u, o) => {
  if (String(u).includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1' }));
  if (String(u).includes('/rest/v1/profiles')) return new Response(JSON.stringify([{ company_id: 'c1', active: true, role }]));
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ supplier: 'Stark', items: [{ name: 'Strøer', qty: 10, unit: 'stk', price: 99 }], notes: '' }) } }] }));
};
const img = 'data:image/jpeg;base64,/9j/4AAQ';
let r = await handler(mk({ image: img }), {}, { env, fetch: fetchOk('admin') }); let j = await r.json();
t('ok', r.status === 200 && j.items.length === 1 && j.supplier === 'Stark' && !('price' in j.items[0]));
r = await handler(mk({ image: img }), {}, { env, fetch: fetchOk('gaest') }); t('gæst afvist', r.status === 403);
r = await handler(mk({ image: 'http://evil' }), {}, { env, fetch: fetchOk('admin') }); t('format', r.status === 415);
r = await handler(new Request('https://x/f', { method: 'POST', body: '{}' }), {}, { env, fetch: fetchOk('admin') }); t('uden token', r.status === 401);
console.log(ok + ' ok, ' + bad + ' fejl');
