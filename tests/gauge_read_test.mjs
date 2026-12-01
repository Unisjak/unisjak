import fn, { mergeScreens } from '../netlify/functions/gauge-read.mjs';
import assert from 'node:assert';
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'a', OPENAI_API_KEY: 'sk-test' };
let sent;
const reply = { screens: [{ type: 'density', wd: 1786, max_pct: 84.6, voids_pct: 15.4, moist: null, dd: null, moist_pct: null, pr_pct: null, low: [] }, { type: 'moisture', wd: null, moist: 101, dd: '1685', moist_pct: '6,0', pr_pct: 93.6, low: ['moist'] }] };
const mk = (me = { company_id: 'c', active: true }, content = JSON.stringify(reply), status = 200) => async (u, o) => {
  if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u' + Math.random() }), { status: 200 });
  if (u.includes('/rest/v1/profiles')) return new Response(JSON.stringify(me ? [me] : []), { status: 200 });
  if (u.includes('chat/completions')) { sent = JSON.parse(o.body); return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status }); }
  throw new Error(u);
};
const B64 = Buffer.alloc(900, 7).toString('base64');
const req = (b, h = {}) => new Request('https://s/x', { method: 'POST', body: JSON.stringify(b), headers: { authorization: 'Bearer t', 'content-type': 'application/json', ...h } });
let r = await fn(req({ images: [B64, 'data:image/jpeg;base64,' + B64] }), {}, { env, fetch: mk() }); let j = await r.json();
assert.equal(r.status, 200); assert.equal(j.ok, true);
assert.deepEqual(j.values, { wd: 1786, max_pct: 84.6, voids_pct: 15.4, moist: 101, dd: 1685, moist_pct: 6, pr_pct: 93.6 });
assert.deepEqual(j.low, ['moist']); assert.deepEqual(j.seen, ['density', 'moisture']);
assert.equal(sent.model, 'gpt-4o'); assert.equal(sent.messages[1].content.filter(c => c.type === 'image_url').length, 2);
assert.ok(sent.messages[1].content[1].image_url.url.startsWith('data:image/jpeg;base64,'));
// urimelige tal sorteres fra
const m = mergeScreens([{ type: 'density', wd: 17860, max_pct: 84.6, voids_pct: 15.4 }]);
assert.equal(m.values.wd, null); assert.equal(m.values.max_pct, 84.6); assert.ok(m.low.includes('wd'));
assert.equal((await fn(req({ images: [B64] }), {}, { env: { ...env, OPENAI_API_KEY: '' }, fetch: mk() })).status, 503);
assert.equal((await fn(req({ images: [B64] }, { authorization: '' }), {}, { env, fetch: mk() })).status, 401);
assert.equal((await fn(req({ images: [B64] }), {}, { env, fetch: mk({ active: false }) })).status, 403);
assert.equal((await fn(req({ images: [] }), {}, { env, fetch: mk() })).status, 400);
assert.equal((await fn(req({ images: ['hej!'] }), {}, { env, fetch: mk() })).status, 415);
assert.equal((await fn(req({ images: [Buffer.alloc(4e6, 1).toString('base64')] }), {}, { env, fetch: mk() })).status, 413);
assert.equal((await fn(req({ images: [B64] }), {}, { env, fetch: mk(undefined, 'ikke json') })).status, 422);
assert.equal((await fn(req({ images: [B64] }), {}, { env, fetch: mk(undefined, '{}', 500) })).status, 502);
assert.equal((await fn(new Request('https://s/x', { method: 'GET' }), {}, { env, fetch: mk() })).status, 405);
console.log('gauge-read OK');
