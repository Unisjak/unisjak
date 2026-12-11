import handler, { draftBody } from '../netlify/functions/economic.mjs';
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : (bad++, console.log('FAIL', n)); };
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k', SUPABASE_SERVICE_ROLE_KEY: 's', ECONOMIC_APP_SECRET_TOKEN: 'sec', ECONOMIC_APP_PUBLIC_TOKEN: 'pub' };
const mk = (body, tok = 't') => new Request('https://x/f', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify(body) });
const IID = '11111111-1111-1111-1111-111111111111';
const calls = []; let stored = null, sentDraft = null, extNo = '12', ecCust = { customerNumber: 12, paymentTerms: { paymentTermsNumber: 3 }, vatZone: { vatZoneNumber: 1 }, layout: { layoutNumber: 9 } };
const fo = role => async (u, o = {}) => {
  u = String(u); calls.push((o.method || 'GET') + ' ' + u);
  if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1' }));
  if (u.includes('/rest/v1/profiles')) return new Response(JSON.stringify([{ company_id: 'c1', active: true, role }]));
  if (u.includes('/rest/v1/accounting_links') && (o.method || 'GET') === 'GET') return new Response(JSON.stringify(stored ? [{ grant_token: 'GT-123456', agreement_name: 'Torben ApS', agreement_no: '99' }] : []));
  if (u.includes('/rest/v1/accounting_links') && o.method === 'POST') { stored = JSON.parse(o.body); return new Response('', { status: 201 }); }
  if (u.includes('/rest/v1/accounting_links') && o.method === 'DELETE') { stored = null; return new Response(null, { status: 204 }); }
  if (u.includes('/rest/v1/invoices') && (o.method || 'GET') === 'GET') return new Response(JSON.stringify([{ id: IID, customer_id: 'k1', invoice_date: '2026-12-11', due_date: '2026-12-25', reference: 'Sag 1' }]));
  if (u.includes('/rest/v1/invoices') && o.method === 'PATCH') return new Response(null, { status: 204 });
  if (u.includes('/rest/v1/invoice_lines')) return new Response(JSON.stringify([{ text: 'Timer', qty: 10, unit: 't', unit_price: 630 }]));
  if (u.includes('/rest/v1/customers')) return new Response(JSON.stringify([{ name: 'Syd Havn', cvr: '12345678', ext_no: extNo }]));
  if (u.endsWith('/self')) return (o.headers['X-AgreementGrantToken'] === 'GT-123456' ? new Response(JSON.stringify({ agreementNumber: 99, company: { name: 'Torben ApS' } })) : new Response('', { status: 401 }));
  if (u.includes('restapi.e-conomic.com/customers/12')) return new Response(JSON.stringify(ecCust));
  if (u.includes('/invoices/drafts')) { sentDraft = JSON.parse(o.body); return new Response(JSON.stringify({ draftInvoiceNumber: 1042 }), { status: 201 }); }
  return new Response('{}', { status: 404 });
};
let r = await handler(mk({ action: 'connect_url' }), {}, { env, fetch: fo('admin') }); let j = await r.json();
t('connect_url', r.status === 200 && /appPublicToken=pub/.test(j.url) && /redirectUrl=https%3A%2F%2Funisjak\.dk%2F%3Fecon%3D1/.test(j.url));
r = await handler(mk({ action: 'connect_url' }), {}, { env, fetch: fo('projektchef') }); t('projektchef må ikke forbinde', r.status === 403);
r = await handler(mk({ action: 'status' }), {}, { env, fetch: fo('svend') }); t('svend afvist', r.status === 403);
r = await handler(mk({ action: 'save', token: 'forkert-token' }), {}, { env, fetch: fo('admin') }); t('forkert token afvist', r.status === 400 && !stored);
r = await handler(mk({ action: 'save', token: 'GT-123456' }), {}, { env, fetch: fo('admin') }); j = await r.json(); t('gem', r.status === 200 && j.name === 'Torben ApS' && stored.grant_token === 'GT-123456');
r = await handler(mk({ action: 'status' }), {}, { env, fetch: fo('projektchef') }); j = await r.json(); t('status', j.connected === true && j.name === 'Torben ApS' && !('grant_token' in j) && !JSON.stringify(j).includes('GT-123456'));
r = await handler(mk({ action: 'send_invoice', invoice_id: IID }), {}, { env, fetch: fo('projektchef') }); j = await r.json();
t('send', r.status === 200 && j.ref === '1042' && sentDraft.customer.customerNumber === 12 && sentDraft.paymentTerms.paymentTermsNumber === 3 && sentDraft.layout.layoutNumber === 9 && sentDraft.lines[0].unitNetPrice === 630 && sentDraft.lines[0].quantity === 10);
extNo = ''; ecCust = null; r = await handler(mk({ action: 'send_invoice', invoice_id: IID }), {}, { env, fetch: fo('admin') }); t('kunde mangler i e-conomic', r.status === 422 && (await r.json()).error === 'nocustomer');
r = await handler(mk({ action: 'send_invoice', invoice_id: 'x' }), {}, { env, fetch: fo('admin') }); t('ugyldigt id', r.status === 400);
r = await handler(mk({ action: 'disconnect' }), {}, { env, fetch: fo('admin') }); t('afbryd', r.status === 200 && !stored);
r = await handler(mk({ action: 'send_invoice', invoice_id: IID }), {}, { env, fetch: fo('admin') }); t('ikke forbundet', r.status === 409);
t('draftBody', draftBody({ invoice_date: '2026-12-11' }, [{ text: 'A', qty: 2, unit_price: null }], { name: 'K' }, { customerNumber: 1, paymentTerms: { paymentTermsNumber: 1 }, vatZone: { vatZoneNumber: 1 } }, 1).lines[0].unitNetPrice === 0);
console.log(ok + ' ok, ' + bad + ' fejl');
