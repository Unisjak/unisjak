// Netlify Function: site  – serverer kundernes hjemmesider (UniSjak Hjemmeside).
//   GET  /s/<subdomæne>             offentlig side (kun hvis udgivet)
//   POST /s/<subdomæne>/kontakt     kontaktformular -> lead i appen + mail til kunden (reply-to = besøgende)
//   POST /.netlify/functions/site?preview=1   (Bearer = indlogget admin/mester) -> HTML af kladden i appen
//   Host <sub>.unisjak.dk eller kundens eget domæne virker også, når DNS peger hertil.
// Miljø: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY
import { renderSite, TEMPLATES } from './_lib/website.mjs';
import { FROM_SYSTEM, serviceRpc, esc } from './_lib/crm-auth.mjs';

const html = (body, status = 200, cache = 'public, max-age=60') => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' } });
const jres = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const notFound = () => html('<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Siden findes ikke</title><body style="font-family:system-ui;max-width:520px;margin:15vh auto;padding:0 20px"><h1>Siden findes ikke</h1><p>Hjemmesiden er ikke udgivet endnu, eller adressen er forkert.</p>', 404, 'no-store');
const SUB = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const hits = new Map();
function limited(ip, max = 6) { const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 3600_000); if (a.length >= max) { hits.set(ip, a); return true; } a.push(now); hits.set(ip, a); if (hits.size > 2000) hits.clear(); return false; }

async function rpcAnon(env, fn, args, token) {
  const r = await fetch(`${env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + (token || env.SUPABASE_ANON_KEY), 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch { /* ignore */ }
  return { ok: r.ok, data: d };
}
const imgBase = env => `${env.SUPABASE_URL.replace(/\/+$/, '')}/storage/v1/object/public/website-photos`;
const clip = (v, n) => String(v ?? '').slice(0, n);

// Kun disse felter må kladden i forhåndsvisningen overstyre (alt andet kommer fra databasen)
function mergeDraft(base, b) {
  const o = { ...base, active: false };
  for (const [k, n] of [['trade', 80], ['headline', 140], ['about_text', 3000], ['contact_phone', 40], ['contact_email', 160], ['cvr', 20], ['city', 80], ['logo_path', 300], ['hero_path', 300]]) if (k in b) o[k] = clip(b[k], n) || null;
  if (TEMPLATES.includes(b.template)) o.template = b.template;
  if (b.theme && typeof b.theme === 'object') o.theme = { color: clip(b.theme.color, 7), font: clip(b.theme.font, 8) };
  if (b.sections && typeof b.sections === 'object') o.sections = Object.fromEntries(['ydelser', 'referencer', 'om', 'faq', 'proces', 'kontakt'].map(k => [k, b.sections[k] !== false]));
  if (b.extra && typeof b.extra === 'object') o.extra = { sub: clip(b.extra.sub, 200), hours: clip(b.extra.hours, 120), areas: clip(b.extra.areas, 200), faq: (Array.isArray(b.extra.faq) ? b.extra.faq : []).slice(0, 10).map(f => ({ q: clip(f?.q, 150), a: clip(f?.a, 600) })) };
  if (Array.isArray(b.services)) o.services = b.services.slice(0, 12).map(s => ({ title: clip(s?.title, 80), text: clip(s?.text, 300) }));
  return o;
}

export default async (req) => {
  const env = process.env;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return jres({ error: 'not configured' }, 500);
  const url = new URL(req.url);

  // --- forhåndsvisning af kladde i appen ---
  if (url.searchParams.get('preview') === '1') {
    if (req.method !== 'POST') return jres({ error: 'method' }, 405);
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return jres({ error: 'unauthorized' }, 401);
    const base = await rpcAnon(env, 'website_preview', {}, token);
    if (!base.ok || !base.data) return jres({ error: 'forbidden' }, 403);
    let b; try { b = await req.json(); } catch { b = {}; }
    return html(renderSite(mergeDraft(base.data, b || {}), { preview: true, imgBase: imgBase(env), formAction: '' }), 200, 'no-store');
  }

  // --- find siden: /s/<sub>[/kontakt], ellers Host ---
  const parts = (url.searchParams.get('p') || '').split('/').filter(Boolean);
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').toLowerCase().split(':')[0];
  let sub = null, domain = null, action = parts[1] || '';
  if (parts[0]) sub = parts[0].toLowerCase();
  else { const m = host.match(/^([a-z0-9-]+)\.unisjak\.dk$/); if (m && m[1] !== 'www') sub = m[1]; else if (!/(^|\.)unisjak\.dk$|netlify\.app$|workers\.dev$|localhost/.test(host)) domain = host.replace(/^www\./, ''); }
  if (sub && !SUB.test(sub)) return notFound();

  // --- kontaktformular ---
  if (action === 'kontakt') {
    if (req.method !== 'POST' || !sub) return jres({ error: 'method' }, 405);
    if (!env.SUPABASE_SERVICE_ROLE_KEY) return jres({ error: 'not configured' }, 500);
    let b; try { b = await req.json(); } catch { return jres({ error: 'json' }, 400); }
    if (b.web || Number(b.t) < 2500) return jres({ ok: true });                // honeypot / for hurtig = bot: lad som om
    const ip = (req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'x';
    if (limited(ip)) return jres({ error: 'limit' }, 429);
    const name = clip(b.name, 120).trim(), msg = clip(b.msg, 3000).trim(), email = clip(b.email, 160).trim(), phone = clip(b.phone, 40).trim();
    if (!name || !msg) return jres({ error: 'invalid' }, 400);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return jres({ error: 'invalid' }, 400);
    const r = await serviceRpc(env)('website_lead_add', { p_sub: sub, p_name: name, p_phone: phone || null, p_email: email || null, p_msg: msg });
    if (!r.ok) return jres({ error: /limit/.test(r.text) ? 'limit' : 'failed' }, /limit/.test(r.text) ? 429 : 502);
    const to = r.data?.to;
    if (to && env.RESEND_API_KEY) {
      const line = (k, v) => v ? `<p style="margin:4px 0"><b>${k}:</b> ${esc(v)}</p>` : '';
      const body = { from: FROM_SYSTEM, to, ...(email ? { reply_to: email } : {}), subject: `Ny henvendelse fra hjemmesiden – ${name}`, html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#12233F">${line('Navn', name)}${line('Telefon', phone)}${line('E-mail', email)}<p style="margin:14px 0 4px"><b>Besked</b></p><p style="white-space:pre-wrap;margin:0">${esc(msg)}</p><p style="color:#566070;font-size:12px;margin-top:18px">Sendt via din hjemmeside. Henvendelsen ligger også gemt i UniSjak.${email ? ' Du kan svare direkte på denne mail.' : ''}</p></div>` };
      const m = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
      if (!m || !m.ok) console.error('website mail', m && m.status);
    }
    return jres({ ok: true });
  }

  // --- offentlig side ---
  if (req.method !== 'GET' && req.method !== 'HEAD') return jres({ error: 'method' }, 405);
  if (!sub && !domain) return notFound();
  const r = await rpcAnon(env, 'website_public', { p_sub: sub, p_domain: domain });
  if (!r.ok || !r.data) return notFound();
  const d = r.data;
  const origin = domain ? `https://${domain}` : (host.endsWith('.unisjak.dk') && !parts[0] ? `https://${d.subdomain}.unisjak.dk` : `${url.origin}/s/${d.subdomain}`);
  return html(renderSite(d, { imgBase: imgBase(env), formAction: `/s/${d.subdomain}/kontakt`, canonical: origin }));
};
