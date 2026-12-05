// Test af netlify/functions/site.mjs med mocket Supabase/Resend (ingen netværk)
import site from '../netlify/functions/site.mjs';
const calls = [];
const DB = { sub: 'birn-transport', active: true, lead: 0 };
const PUB = { name: 'Birn <b>Transport</b>', subdomain: 'birn-transport', domain: null, template: 'moderne', theme: { color: '#FF5500', font: 'sans' }, sections: {}, trade: 'Vognmand', headline: 'H', about_text: 'Om\n\nos', services: [{ title: 'Grus', text: 'T' }], contact_phone: '12 34', contact_email: 'kunde@firma.dk', cvr: '1', city: 'Randers', logo_path: null, hero_path: null, active: true, photos: [{ path: 'c1/a.jpg', caption: 'x', category: 'Før/efter' }] };
globalThis.fetch = async (u, o = {}) => {
  u = String(u); calls.push([u.replace(/^https:\/\/[^/]+/, ''), o.body || '']);
  const ok = (d, s = 200) => new Response(JSON.stringify(d), { status: s });
  if (u.includes('/rpc/website_public')) { const b = JSON.parse(o.body); return ok(DB.active && (b.p_sub === DB.sub || b.p_domain === 'birntransport.dk') ? PUB : null); }
  if (u.includes('/rpc/website_preview')) return o.headers.Authorization === 'Bearer good' ? ok(PUB) : ok(null);
  if (u.includes('/rpc/website_lead_add')) { if (++DB.lead > 2) return new Response('limit', { status: 400 }); return ok({ lead: 'l1', to: 'kunde@firma.dk', company: 'Birn' }); }
  if (u.includes('api.resend.com')) return ok({ id: 'm' });
  return new Response('?', { status: 500 });
};
Object.assign(process.env, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'svc', RESEND_API_KEY: 're' });
const R = (path, init) => new Request('https://unisjak.dk' + path, init);
const out = {};
let r = await site(R('/s?p=birn-transport')); const h = await r.text();
out.page = [r.status, /<title>Vognmand i Randers – Birn &lt;b&gt;Transport&lt;\/b&gt;<\/title>/.test(h), !h.includes('<b>Transport</b>'), h.includes('application/ld+json'), !/noindex/.test(h), h.includes('/storage/v1/object/public/website-photos/c1/a.jpg'), h.includes('action') || h.includes('data-a="/s/birn-transport/kontakt"')];
r = await site(R('/s?p=ukendt-side')); out.unknown = r.status;
r = await site(R('/s?p=..%2Fetc')); out.badsub = r.status;
DB.active = false; r = await site(R('/s?p=birn-transport')); out.draft = r.status; DB.active = true;
r = await site(new Request('https://birntransport.dk/', { headers: { host: 'www.birntransport.dk' } })); out.domain = r.status;
const post = (b, p = 'birn-transport/kontakt') => site(R('/s?p=' + p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-nf-client-connection-ip': '1.2.3.' + Math.floor(Math.random() * 200) }, body: JSON.stringify(b) }));
const n0 = calls.length;
r = await post({ name: 'A', msg: 'hej', web: 'bot', t: 9000 }); out.honey = [r.status, calls.length - n0];
r = await post({ name: 'A', msg: 'hej', t: 500 }); out.fast = [r.status, calls.length - n0];
r = await post({ name: '', msg: 'x', t: 9000 }); out.invalid = r.status;
r = await post({ name: 'Per', msg: 'Pris?', email: 'per@x.dk', phone: '1', t: 9000 }); out.ok = r.status;
const mail = calls.find(c => c[0] === '/emails'); const mb = JSON.parse(mail[1]); out.mail = [mb.to, mb.reply_to, mb.from, /Per/.test(mb.html)];
r = await post({ name: 'Per', msg: 'igen', t: 9000 }); out.second = r.status;
r = await post({ name: 'Per', msg: 'tredje', t: 9000 }); out.limit = r.status;
r = await site(R('/.netlify/functions/site?preview=1', { method: 'POST', body: '{}' })); out.prevNoAuth = r.status;
r = await site(R('/.netlify/functions/site?preview=1', { method: 'POST', headers: { authorization: 'Bearer bad' }, body: '{}' })); out.prevBad = r.status;
r = await site(R('/.netlify/functions/site?preview=1', { method: 'POST', headers: { authorization: 'Bearer good' }, body: JSON.stringify({ headline: '<script>x</script>Ny', template: 'kompakt', theme: { color: 'red;}body{display:none' }, active: true, subdomain: 'hack', services: 'ikke-liste', extra: { sub: '<i>x</i>', faq: [{ q: 'Q?', a: 'A.' }] } }) })); const ph = await r.text();
out.preview = [r.status, !ph.includes('<script>x</script>'), ph.includes('Forhåndsvisning'), /noindex/.test(ph), !ph.includes('red;}body'), /--a:#FF5500/.test(ph), !ph.includes('<i>x</i>'), ph.includes('FAQPage')];
console.log(JSON.stringify(out, null, 1));
