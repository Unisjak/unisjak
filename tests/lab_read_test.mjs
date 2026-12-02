import fn, { cleanMaterials } from '../netlify/functions/lab-read.mjs';
import assert from 'node:assert';
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'a', OPENAI_API_KEY: 'sk-test' };
let sent;
const reply = { materials: [{ name: 'Stabilgrus 0/32', sample: 'P1', proctor: 'Modificeret', dmax: 2.18, wopt: 6.5, low: [] }, { name: 'Bundsand', dmax: 1780, wopt: '9,1', low: ['wopt'] }, { name: 'Dårlig', dmax: 99, wopt: 400 }, { name: '' }], notes: 'ok' };
const mk = (me = { company_id: 'c1', active: true, role: 'admin', features: {} }, content = JSON.stringify(reply), file = 200) => async (u, o) => {
  if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u' + Math.random() }), { status: 200 });
  if (u.includes('/rest/v1/profiles')) return new Response(JSON.stringify(me ? [me] : []), { status: 200 });
  if (u.includes('/storage/v1/object/lab-files/')) return file === 200 ? new Response(Buffer.alloc(900, 5), { status: 200 }) : new Response('x', { status: file });
  if (u.includes('chat/completions')) { sent = JSON.parse(o.body); return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 }); }
  throw new Error(u);
};
const req = (b, h = {}) => new Request('https://s/x', { method: 'POST', body: JSON.stringify(b), headers: { authorization: 'Bearer t', 'content-type': 'application/json', ...h } });
let r = await fn(req({ path: 'c1/abc.pdf' }), {}, { env, fetch: mk() }), j = await r.json();
assert.equal(r.status, 200); assert.equal(j.ok, true); assert.equal(j.materials.length, 3);
assert.deepEqual(j.materials[0], { name: 'Stabilgrus 0/32', sample: 'P1', proctor: 'Modificeret', dmax: 2.18, wopt: 6.5, low: [] });
assert.equal(j.materials[1].dmax, 1.78); assert.equal(j.materials[1].wopt, 9.1);
assert.equal(j.materials[2].dmax, null); assert.equal(j.materials[2].wopt, null); assert.deepEqual(j.materials[2].low.sort(), ['dmax', 'wopt']);
assert.equal(sent.messages[1].content[1].type, 'file'); assert.ok(sent.messages[1].content[1].file.file_data.startsWith('data:application/pdf;base64,'));
r = await fn(req({ path: 'c1/abc.jpg' }), {}, { env, fetch: mk() }); assert.equal(sent.messages[1].content[1].type, 'image_url');
// adgang
assert.equal((await fn(req({ path: 'c1/abc.pdf' }), {}, { env, fetch: mk({ company_id: 'c1', active: true, role: 'svend', features: {} }) })).status, 403);
assert.equal((await fn(req({ path: 'c1/abc.pdf' }), {}, { env, fetch: mk({ company_id: 'c1', active: true, role: 'svend', features: { compact: true } }) })).status, 200);
assert.equal((await fn(req({ path: 'c1/abc.pdf' }), {}, { env, fetch: mk({ company_id: 'c1', active: true, role: 'gaest', features: { compact: true } }) })).status, 403);
assert.equal((await fn(req({ path: 'c2/abc.pdf' }), {}, { env, fetch: mk() })).status, 400);       // andens virksomhed
assert.equal((await fn(req({ path: 'c1/../c2/abc.pdf' }), {}, { env, fetch: mk() })).status, 400);
assert.equal((await fn(req({ path: 'c1/abc.exe' }), {}, { env, fetch: mk() })).status, 400);
assert.equal((await fn(req({ path: 'c1/abc.pdf' }), {}, { env, fetch: mk(undefined, undefined, 404) })).status, 404);
assert.equal((await fn(req({ path: 'c1/abc.pdf' }), {}, { env: { ...env, OPENAI_API_KEY: '' }, fetch: mk() })).status, 503);
assert.equal((await fn(req({ path: 'c1/abc.pdf' }, { authorization: '' }), {}, { env, fetch: mk() })).status, 401);
assert.equal((await fn(req({ path: 'c1/abc.pdf' }), {}, { env, fetch: mk(undefined, 'ikke json') })).status, 422);
assert.equal((await fn(new Request('https://s/x', { method: 'GET' }), {}, { env, fetch: mk() })).status, 405);
assert.deepEqual(cleanMaterials([{ name: 'A', dmax: 0.1 }])[0].low, ['dmax']);
console.log('lab-read OK');
