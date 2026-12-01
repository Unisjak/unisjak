import assert from 'node:assert';
process.env.RESEND_API_KEY = 're_test'; process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_ANON_KEY = 'a'; process.env.SITE_URL = 'https://unisjak.dk';
let sent;
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1', email: 'admin@firma.dk' }), { status: 200 });
  if (u.includes('/rest/v1/profiles')) return new Response(JSON.stringify([{ company_id: 'c1', role: 'admin', active: true, full_name: 'Morten' }]), { status: 200 });
  if (u.includes('/rest/v1/companies')) return new Response(JSON.stringify([{ name: 'Munck' }]), { status: 200 });
  if (u.includes('/rest/v1/invitations')) return new Response(JSON.stringify([{ id: globalThis.__invId, full_name: 'Jan', role: 'svend', expires_at: new Date(Date.now() + 864e5).toISOString() }]), { status: 200 });
  if (u.includes('api.resend.com')) { sent = JSON.parse(o.body); return new Response('{}', { status: 200 }); }
  return new Response('[]', { status: 200 });
};
const { default: fn } = await import('../netlify/functions/send-mail.mjs');
for (const lang of ['da', 'en', 'cs', 'pl']) {
  sent = null;
  const r = await fn(new Request('https://s/x', { method: 'POST', headers: { authorization: 'Bearer t', 'content-type': 'application/json' }, body: JSON.stringify({ action: 'invite', email: 'jan@firma.dk', lang }) }));
  const j = await r.json(); assert.equal(r.status, 200, lang + ' ' + JSON.stringify(j));
  assert.ok(sent.html.includes('https://unisjak.dk/kom-i-gang'), lang + ' html link');
  assert.ok(sent.html.includes('https://unisjak.dk/media/kom-i-gang-mail.jpg'), lang + ' thumbnail');
  assert.ok(sent.text.includes('https://unisjak.dk/kom-i-gang'), lang + ' text link');
  assert.ok(!sent.html.includes('undefined') && !sent.text.includes('undefined'), lang + ' undefined');
}
// invitationslink: knap og tekst peger på ?inv=<id>, så tilmeldingen kender invitationen
globalThis.__invId = '3f2c1d9e-0a4b-4c6d-8e7f-1a2b3c4d5e6f';
sent = null;
await fn(new Request('https://s/x', { method: 'POST', headers: { authorization: 'Bearer t', 'content-type': 'application/json' }, body: JSON.stringify({ action: 'invite', email: 'jan@firma.dk', lang: 'da' }) }));
assert.ok(sent.html.includes('href="https://unisjak.dk/?inv=' + globalThis.__invId + '"'), 'knap med invitationslink');
assert.ok(sent.text.includes('https://unisjak.dk/?inv=' + globalThis.__invId), 'tekst med invitationslink');
// uden id (fx ældre rækker): almindeligt link
globalThis.__invId = undefined; sent = null;
await fn(new Request('https://s/x', { method: 'POST', headers: { authorization: 'Bearer t', 'content-type': 'application/json' }, body: JSON.stringify({ action: 'invite', email: 'jan@firma.dk', lang: 'da' }) }));
assert.ok(sent.html.includes('href="https://unisjak.dk"') && !sent.html.includes('?inv=undefined'), 'reserve-link uden id');
console.log('invite-mail OK');
