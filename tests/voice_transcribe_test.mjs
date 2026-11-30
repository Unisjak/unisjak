import fn from '../netlify/functions/voice-transcribe.mjs';
import assert from 'node:assert';
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'a', OPENAI_API_KEY: 'sk-test' };
let oa, chat;
const mk = (me = { company_id: 'c', active: true }) => async (u, o) => {
  if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1' }), { status: 200 });
  if (u.includes('/rest/v1/profiles')) return new Response(JSON.stringify(me ? [me] : []), { status: 200 });
  if (u.includes('openai.com/v1/audio')) { oa = { u, o }; return new Response(JSON.stringify({ text: ' 20 meter  PEX ' }), { status: 200 }); }
  if (u.includes('chat/completions')) { chat = JSON.parse(o.body); return new Response(JSON.stringify({ choices: [{ message: { content: '{"start":"06:00","end":"15:30","pause":30,"extra":false,"notes":"rør"}' } }] }), { status: 200 }); }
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
{
  const rq = () => new Request('https://s/x?kind=timer&today=2026-11-30', { method: 'POST', body: audio, headers: { authorization: 'Bearer t', 'content-type': 'audio/mp4' } });
  const j2 = await (await fn(rq(), {}, { env, fetch: mk() })).json();
  assert.equal(j2.data.start, '06:00'); assert.equal(chat.model, 'gpt-4o-mini'); assert.ok(chat.messages[0].content.includes('2026-11-30'));
  const j3 = await (await fn(rq(), {}, { env: { ...env, OPENAI_STRUCT_MODEL: 'off' }, fetch: mk() })).json(); assert.ok(!j3.data && j3.text);
  const j4 = await (await fn(new Request('https://s/x?kind=task', { method: 'POST', body: audio, headers: { authorization: 'Bearer t', 'content-type': 'audio/mp4' } }), {}, { env, fetch: mk() })).json(); assert.ok(!j4.data);
}
console.log('voice-transcribe OK');
