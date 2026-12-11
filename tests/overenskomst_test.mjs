import handler, { cleanPosts } from '../netlify/functions/overenskomst-read.mjs';
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : (bad++, console.log('FAIL', n)); };
const c = cleanPosts([{ label: 'Pension', kind: 'pct', value: '8,0', quote: 'x', page: 'side 12' }, { label: 'AM-bidrag', kind: 'pct', value: 8 }, { label: 'Fejl', kind: 'pct', value: 400 }, { label: 'Fond', kind: 'kr_t', value: 1.5 }, { label: '', value: 3 }]);
t('rens', c.length === 2 && c[0].value === 8 && c[0].page === '12' && c[1].kind === 'kr_t');
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k', OPENAI_API_KEY: 'o' };
const mk = (body, tok = 't') => new Request('https://x/f', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify(body) });
const fo = role => async u => {
  if (String(u).includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1' }));
  if (String(u).includes('/rest/v1/profiles')) return new Response(JSON.stringify([{ company_id: 'c1', active: true, role }]));
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ items: [{ label: 'Pension', kind: 'pct', value: 12, quote: 'q', page: '3' }], notes: '' }) } }] }));
};
const txt = 'a '.repeat(300);
let r = await handler(mk({ text: txt }), {}, { env, fetch: fo('admin') }); let j = await r.json();
t('ok', r.status === 200 && j.items.length === 1 && j.items[0].value === 12);
r = await handler(mk({ text: txt }), {}, { env, fetch: fo('projektleder') }); t('projektleder afvist', r.status === 403);
r = await handler(mk({ text: txt }), {}, { env, fetch: fo('svend') }); t('svend afvist', r.status === 403);
r = await handler(mk({ text: 'kort' }), {}, { env, fetch: fo('admin') }); t('for kort', r.status === 415);
r = await handler(new Request('https://x/f', { method: 'POST', body: '{}' }), {}, { env, fetch: fo('admin') }); t('uden token', r.status === 401);
console.log(ok + ' ok, ' + bad + ' fejl');
