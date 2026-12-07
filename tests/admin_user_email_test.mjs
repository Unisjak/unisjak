import h from '../netlify/functions/admin-user-email.mjs';
import assert from 'node:assert/strict';
const A = '11111111-1111-4111-8111-111111111111', T = '22222222-2222-4222-8222-222222222222', X = '33333333-3333-4333-8333-333333333333';
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'a', SUPABASE_SERVICE_ROLE_KEY: 's' };
const profs = { [A]: { id: A, company_id: 'c1', role: 'admin', active: true }, [T]: { id: T, company_id: 'c1', role: 'svend', active: true }, [X]: { id: X, company_id: 'c2', role: 'svend', active: true } };
function mk(callerId, putStatus = 200) {
  const calls = [];
  const fetch = async (u, o = {}) => {
    calls.push([u, o.method || 'GET', o.body]);
    const R = (s, b) => new Response(JSON.stringify(b), { status: s });
    if (u.endsWith('/auth/v1/user')) return R(200, { id: callerId });
    if (u.includes('/rest/v1/profiles')) return R(200, [profs[decodeURIComponent(u.match(/id=eq\.([^&]+)/)[1])]].filter(Boolean));
    if (u.includes('/auth/v1/admin/users/')) return o.method === 'PUT' ? R(putStatus, { email: JSON.parse(o.body).email }) : R(200, { email: 'gammel@x.dk' });
    throw new Error(u);
  };
  return { fetch, calls };
}
const call = async (m, body, tok = 't') => h(new Request('http://x', { method: 'POST', headers: tok ? { authorization: 'Bearer ' + tok } : {}, body: JSON.stringify(body) }), {}, { env, fetch: m.fetch });
let m = mk(A); let r = await call(m, { user_id: T }); assert.equal(r.status, 200); assert.equal((await r.json()).email, 'gammel@x.dk');
m = mk(A); r = await call(m, { user_id: T, email: ' Ny@X.dk ' }); assert.equal(r.status, 200); assert.equal((await r.json()).email, 'ny@x.dk');
assert.deepEqual(JSON.parse(m.calls.find(c => c[1] === 'PUT')[2]), { email: 'ny@x.dk', email_confirm: true });
m = mk(T); r = await call(m, { user_id: T, email: 'a@b.dk' }); assert.equal(r.status, 403, 'svend må ikke');
m = mk(A); r = await call(m, { user_id: X, email: 'a@b.dk' }); assert.equal(r.status, 403, 'andet firma');
assert.ok(!m.calls.some(c => c[1] === 'PUT'));
m = mk(A); r = await call(m, { user_id: T, email: 'ikke-en-mail' }); assert.equal(r.status, 400);
m = mk(A, 422); r = await call(m, { user_id: T, email: 'a@b.dk' }); assert.equal(r.status, 409);
m = mk(A); r = await call(m, { user_id: T }, ''); assert.equal(r.status, 401);
console.log('admin-user-email OK');
m = mk(A); r = await call(m, { user_id: T, password: 'nyhemmelig1' }); assert.equal(r.status, 200);
assert.deepEqual(JSON.parse(m.calls.find(c => c[1] === 'PUT')[2]), { password: 'nyhemmelig1' });
m = mk(A); r = await call(m, { user_id: T, password: 'kort' }); assert.equal(r.status, 400);
m = mk(T); r = await call(m, { user_id: T, password: 'nyhemmelig1' }); assert.equal(r.status, 403);
console.log('pw OK');
