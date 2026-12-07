import h from '../netlify/functions/invite-signup.mjs';
import assert from 'node:assert/strict';
const I = '11111111-1111-4111-8111-111111111111';
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 's' };
function mk(rows, postStatus = 200) {
  const calls = [];
  const fetch = async (u, o = {}) => {
    calls.push([u, o.method || 'GET', o.body]);
    const R = (s, b) => new Response(JSON.stringify(b), { status: s });
    if (u.includes('/rest/v1/invitations')) return R(200, rows);
    if (u.endsWith('/auth/v1/admin/users')) return R(postStatus, { id: 'u' });
    throw new Error(u);
  };
  return { fetch, calls };
}
const call = (m, body) => h(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }), {}, { env, fetch: m.fetch });
let m = mk([{ id: I, email: 'Ny@X.dk', full_name: 'Ny Mand' }]); let r = await call(m, { inv: I, password: 'hemmelig123' });
assert.equal(r.status, 200); assert.equal((await r.json()).email, 'ny@x.dk');
const b = JSON.parse(m.calls.find(c => c[1] === 'POST')[2]); assert.equal(b.email_confirm, true); assert.equal(b.email, 'ny@x.dk');
assert.ok(m.calls[0][0].includes('accepted_at=is.null') && m.calls[0][0].includes('expires_at=gt.'));
m = mk([]); r = await call(m, { inv: I, password: 'hemmelig123' }); assert.equal(r.status, 404); assert.ok(!m.calls.some(c => c[1] === 'POST'));
m = mk([{ id: I, email: 'a@b.dk' }]); r = await call(m, { inv: I, password: 'kort' }); assert.equal(r.status, 400);
m = mk([{ id: I, email: 'a@b.dk' }]); r = await call(m, { inv: 'x', password: 'hemmelig123' }); assert.equal(r.status, 400);
m = mk([{ id: I, email: 'a@b.dk' }], 422); r = await call(m, { inv: I, password: 'hemmelig123' }); assert.equal(r.status, 409);
console.log('invite-signup OK');
