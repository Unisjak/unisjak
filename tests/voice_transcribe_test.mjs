import fn from '../netlify/functions/voice-transcribe.mjs';
import assert from 'node:assert';
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'a', OPENAI_API_KEY: 'sk-test' };
let oa;
const mk = (me = { company_id: 'c', active: true }) => async (u, o) => {
  if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1' }), { status: 200 });
  if (u.includes('/rest/v1/profiles')) return new Response(JSON.stringify(me ? [me] : []), { status: 200 });
  if (u.includes('openai.com')) { oa = { u, o }; return new Response(JSON.stringify({ text: ' 20 meter  PEX ' }), { status: 200 }); }
  throw new Error(u);
};
const req = (b, h = {}) => new Request('https://s/.netlify/functions/voice-transcribe?hint=Rehau', { method: 'POST', body: b, headers: { authorization: 'Bearer t', 'content-type': 'audio/webm;codecs=opus', ...h } });
const audio = new Uint8Array(2000);
let r = await fn(req(audio), {}, { env, fetch: mk() }); let j = await r.json();
assert.equal(r.status, 200); assert.equal(j.text, '20 meter PEX');
assert.equal(oa.o.body.get('language'), 'da'); assert.equal(oa.o.body.get('model'), 'gpt-4o-transcribe');
assert.ok(oa.o.body.get('prompt').includes('PEX') && oa.o.body.get('prompt').includes('Rehau'));
assert.equal(oa.o.headers.Authorization, 'Bearer sk-test');
assert.equal((await fn(req(audio), {}, { env: { ...env, OPENAI_API_KEY: '' }, fetch: mk() })).status, 503);
assert.equal((await fn(req(audio, { authorization: '' }), {}, { env, fetch: mk() })).status, 401);
assert.equal((await fn(req(audio), {}, { env, fetch: mk({ active: false }) })).status, 403);
assert.equal((await fn(req(audio, { 'content-type': 'text/plain' }), {}, { env, fetch: mk() })).status, 415);
assert.equal((await fn(req(new Uint8Array(10)), {}, { env, fetch: mk() })).status, 400);
assert.equal((await fn(req(new Uint8Array(6e6)), {}, { env, fetch: mk() })).status, 413);
assert.equal((await fn(new Request('https://s/x', { method: 'GET' }), {}, { env, fetch: mk() })).status, 405);
console.log('voice-transcribe OK');
