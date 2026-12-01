import assert from 'node:assert';
process.env.RESEND_API_KEY = 're_test'; process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_ANON_KEY = 'a'; process.env.SITE_URL = 'https://unisjak.dk';
let sent;
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1', email: 'admin@firma.dk' }), { status: 200 });
  if (u.includes('/rest/v1/profiles')) return new Response(JSON.stringify([{ company_id: 'c1', role: 'admin', active: true, full_name: 'Morten' }]), { status: 200 });
  if (u.includes('/rest/v1/companies')) return new Response(JSON.stringify([{ name: 'Munck' }]), { status: 200 });
  if (u.includes('/rest/v1/invitations')) return new Response(JSON.stringify([{ full_name: 'Jan', role: 'svend', expires_at: new Date(Date.now() + 864e5).toISOString() }]), { status: 200 });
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
console.log('invite-mail OK');
