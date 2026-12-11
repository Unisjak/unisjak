// Netlify Function: economic  (forbindelse til e-conomic: kunden godkender, UniSjak sender faktura-kladder)
// POST JSON { action }:
//   status                       → { connected, name?, no? }                   (admin, projektchef)
//   connect_url                  → { url }  kundens godkendelses-side hos e-conomic   (kun admin)
//   save { token }               → { ok, name }  gemmer AgreementGrantToken efter test mod /self   (kun admin)
//   disconnect                   → { ok }                                         (kun admin)
//   send_invoice { invoice_id }  → { ok, ref }  opretter en KLADDE i e-conomic       (admin, projektchef)
// Tokens gemmes i accounting_links (kun læsbar med service role) og forlader aldrig serveren.
// Miljø: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ECONOMIC_APP_SECRET_TOKEN, ECONOMIC_APP_PUBLIC_TOKEN, SITE_URL (valgfri).
import { json, UUID } from './_lib/crm-auth.mjs';

const API = 'https://restapi.e-conomic.com';
const TOK = /^[A-Za-z0-9_.-]{8,300}$/;
export const draftBody = (inv, lines, cust, ec, layoutNo) => ({
  date: String(inv.invoice_date || new Date().toISOString().slice(0, 10)).slice(0, 10),
  dueDate: inv.due_date || undefined,
  currency: cust.currency || 'DKK',
  paymentTerms: { paymentTermsNumber: ec.paymentTerms?.paymentTermsNumber },
  customer: { customerNumber: ec.customerNumber },
  recipient: { name: String(cust.name || ec.name || '').slice(0, 250), address: cust.address || ec.address || undefined, zip: cust.zip || ec.zip || undefined, city: cust.city || ec.city || undefined, vatZone: { vatZoneNumber: ec.vatZone?.vatZoneNumber } },
  layout: { layoutNumber: layoutNo },
  references: inv.reference ? { other: String(inv.reference).slice(0, 250) } : undefined,
  lines: lines.map((l, i) => ({
    lineNumber: i + 1, sortKey: i + 1,
    description: String(l.text || '').slice(0, 2500) + (l.item_no ? ' (' + l.item_no + ')' : ''),
    quantity: Number(l.qty) || 0, unitNetPrice: l.unit_price == null ? 0 : Number(l.unit_price),
    ...(l.unit ? { unit: undefined } : {})
  }))
});
export default async (req, _ctx, deps = {}) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = deps.env || process.env, f = deps.fetch || fetch;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 500);
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  let body; try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const action = String(body?.action || '');
  const SV = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  try {
    const u = await f(base + '/auth/v1/user', { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token } }); if (!u.ok) return json({ error: 'unauthorized' }, 401);
    const me = await u.json(); if (!me?.id) return json({ error: 'unauthorized' }, 401);
    const pr = await f(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(me.id)}&select=company_id,role,active,is_draft`, { headers: SV });
    const prof = pr.ok ? (await pr.json())?.[0] : null;
    if (!prof || prof.active !== true || !prof.company_id) return json({ error: 'forbidden' }, 403);
    const cid = prof.company_id, isAdmin = prof.role === 'admin', canSend = isAdmin || prof.role === 'projektchef';
    if (!canSend) return json({ error: 'forbidden' }, 403);
    const link = async () => { const r = await f(`${base}/rest/v1/accounting_links?company_id=eq.${cid}&select=grant_token,agreement_name,agreement_no`, { headers: SV }); return r.ok ? (await r.json())?.[0] || null : null; };
    const EC = tok => ({ 'X-AppSecretToken': env.ECONOMIC_APP_SECRET_TOKEN || '', 'X-AgreementGrantToken': tok, 'Content-Type': 'application/json' });

    if (action === 'status') { const l = await link(); return json({ ok: true, configured: !!(env.ECONOMIC_APP_SECRET_TOKEN && env.ECONOMIC_APP_PUBLIC_TOKEN), connected: !!l, name: l?.agreement_name || '', no: l?.agreement_no || '' }); }
    if (!isAdmin && ['connect_url', 'save', 'disconnect'].includes(action)) return json({ error: 'forbidden' }, 403);
    if (action === 'connect_url') {
      if (!env.ECONOMIC_APP_PUBLIC_TOKEN) return json({ error: 'not configured' }, 500);
      const site = (env.SITE_URL || 'https://unisjak.dk').replace(/\/+$/, '');
      return json({ ok: true, url: 'https://secure.e-conomic.com/secure/api1/requestaccess.aspx?appPublicToken=' + encodeURIComponent(env.ECONOMIC_APP_PUBLIC_TOKEN) + '&redirectUrl=' + encodeURIComponent(site + '/?econ=1') });
    }
    if (action === 'save') {
      const t = String(body?.token || ''); if (!TOK.test(t)) return json({ error: 'token' }, 400);
      if (!env.ECONOMIC_APP_SECRET_TOKEN) return json({ error: 'not configured' }, 500);
      const s = await f(API + '/self', { headers: EC(t) }); if (!s.ok) return json({ error: 'rejected' }, 400);
      const j = await s.json().catch(() => ({}));
      const name = String(j?.company?.name || j?.agreementName || j?.name || '').slice(0, 200), no = String(j?.agreementNumber || '').slice(0, 20);
      const w = await f(`${base}/rest/v1/accounting_links?on_conflict=company_id`, { method: 'POST', headers: { ...SV, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ company_id: cid, provider: 'e-conomic', grant_token: t, agreement_name: name, agreement_no: no, created_by: me.id }) });
      if (!w.ok) return json({ error: 'upstream' }, 502);
      return json({ ok: true, name, no });
    }
    if (action === 'disconnect') {
      const d = await f(`${base}/rest/v1/accounting_links?company_id=eq.${cid}`, { method: 'DELETE', headers: SV }); return d.ok ? json({ ok: true }) : json({ error: 'upstream' }, 502);
    }
    if (action === 'send_invoice') {
      const iid = String(body?.invoice_id || ''); if (!UUID.test(iid)) return json({ error: 'invoice' }, 400);
      const l = await link(); if (!l) return json({ error: 'notconnected' }, 409);
      const ir = await f(`${base}/rest/v1/invoices?id=eq.${iid}&company_id=eq.${cid}&select=*`, { headers: SV }); const inv = ir.ok ? (await ir.json())?.[0] : null; if (!inv) return json({ error: 'invoice' }, 404);
      if (inv.ext_ref) return json({ error: 'already', ref: inv.ext_ref }, 409);
      const [lr, cr] = await Promise.all([f(`${base}/rest/v1/invoice_lines?invoice_id=eq.${iid}&select=text,qty,unit,item_no,unit_price&order=sort.asc`, { headers: SV }), f(`${base}/rest/v1/customers?id=eq.${encodeURIComponent(inv.customer_id)}&company_id=eq.${cid}&select=name,cvr,address,zip,city,ext_no`, { headers: SV })]);
      const lines = lr.ok ? await lr.json() : [], cust = cr.ok ? (await cr.json())?.[0] : null;
      if (!cust) return json({ error: 'customer' }, 404);
      if (!lines.length) return json({ error: 'nolines' }, 400);
      const H = EC(l.grant_token), get = async p => { const r = await f(API + p, { headers: H }); return r.ok ? r.json() : null; };
      // find kunden i e-conomic: kundenummer fra UniSjak, ellers CVR
      let ec = null;
      if (cust.ext_no && /^\d{1,9}$/.test(String(cust.ext_no).trim())) ec = await get('/customers/' + String(cust.ext_no).trim());
      if (!ec && cust.cvr && /^\d{8}$/.test(String(cust.cvr))) { const s = await get('/customers?filter=corporateIdentificationNumber$eq:' + cust.cvr); ec = s?.collection?.[0] ? await get('/customers/' + s.collection[0].customerNumber) : null; }
      if (!ec || !ec.customerNumber) return json({ error: 'nocustomer' }, 422);
      let layoutNo = ec.layout?.layoutNumber; if (!layoutNo) { const ly = await get('/layouts'); layoutNo = ly?.collection?.[0]?.layoutNumber; }
      if (!ec.paymentTerms?.paymentTermsNumber || !ec.vatZone?.vatZoneNumber || !layoutNo) return json({ error: 'setup' }, 422);
      const r = await f(API + '/invoices/drafts', { method: 'POST', headers: H, body: JSON.stringify(draftBody(inv, lines, cust, ec, layoutNo)) });
      if (!r.ok) { const t = (await r.text()).slice(0, 300); console.error('economic draft', r.status, t); return json({ error: 'rejected', detail: r.status === 401 ? 'auth' : '', status: r.status }, 422); }
      const out = await r.json().catch(() => ({})); const ref = String(out?.draftInvoiceNumber || out?.draftInvoiceNumber === 0 ? out.draftInvoiceNumber : 'ok');
      await f(`${base}/rest/v1/invoices?id=eq.${iid}`, { method: 'PATCH', headers: { ...SV, Prefer: 'return=minimal' }, body: JSON.stringify({ ext_ref: ref, ext_sent_at: new Date().toISOString() }) });
      return json({ ok: true, ref });
    }
    return json({ error: 'action' }, 400);
  } catch (e) { console.error('economic', e?.stack || e); return json({ error: 'upstream' }, 502); }
};
