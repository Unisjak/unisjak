// UniSjak på Cloudflare: én Worker serverer de statiske filer og kører de samme serverfunktioner som på Netlify.
// Funktionerne i netlify/functions bruges uændret, og adresserne (/.netlify/functions/...) er de samme, så appen ikke skal ændres.
// Tidsstyrede funktioner kører kun når CRON_ENABLED = "1" (så de ikke kører dobbelt mens Netlify stadig er i drift).
import * as f0 from '../netlify/functions/admin-user-email.mjs';
import * as f1 from '../netlify/functions/cal.mjs';
import * as f2 from '../netlify/functions/conv-dispatch.mjs';
import * as f3 from '../netlify/functions/conv-sweep.mjs';
import * as f4 from '../netlify/functions/crm-campaign-send.mjs';
import * as f5 from '../netlify/functions/crm-leadfinder.mjs';
import * as f6 from '../netlify/functions/crm-leadnightly.mjs';
import * as f7 from '../netlify/functions/crm-leadplaces.mjs';
import * as f8 from '../netlify/functions/crm-leadsuggest.mjs';
import * as f9 from '../netlify/functions/crm-mail-attachment.mjs';
import * as f10 from '../netlify/functions/crm-mail-send.mjs';
import * as f11 from '../netlify/functions/crm-rules-now.mjs';
import * as f12 from '../netlify/functions/crm-rules-run.mjs';
import * as f13 from '../netlify/functions/cvr-customer.mjs';
import * as f14 from '../netlify/functions/cvr-lookup.mjs';
import * as f15 from '../netlify/functions/delivery-read.mjs';
import * as fW1 from '../netlify/functions/weigh-read.mjs';
import * as fGate from '../netlify/functions/gate.mjs';
import * as f16 from '../netlify/functions/economic.mjs';
import * as f17 from '../netlify/functions/gauge-read.mjs';
import * as f18 from '../netlify/functions/invite-signup.mjs';
import * as f19 from '../netlify/functions/lab-read.mjs';
import * as f20 from '../netlify/functions/lead-notify.mjs';
import * as f21 from '../netlify/functions/overenskomst-read.mjs';
import * as f22 from '../netlify/functions/plan-extend.mjs';
import * as f23 from '../netlify/functions/push-notify.mjs';
import * as f24 from '../netlify/functions/resend-webhook.mjs';
import * as f25 from '../netlify/functions/sa-admin-access.mjs';
import * as f26 from '../netlify/functions/sa-admin-email.mjs';
import * as f27 from '../netlify/functions/sa-enter-company.mjs';
import * as f28 from '../netlify/functions/send-mail.mjs';
import * as f29 from '../netlify/functions/site.mjs';
import * as f30 from '../netlify/functions/super-notify.mjs';
import * as f31 from '../netlify/functions/time-remind.mjs';
import * as f32 from '../netlify/functions/voice-transcribe.mjs';

const FN = {
  'admin-user-email': f0,
  'cal': f1,
  'conv-dispatch': f2,
  'conv-sweep': f3,
  'crm-campaign-send': f4,
  'crm-leadfinder': f5,
  'crm-leadnightly': f6,
  'crm-leadplaces': f7,
  'crm-leadsuggest': f8,
  'crm-mail-attachment': f9,
  'crm-mail-send': f10,
  'crm-rules-now': f11,
  'crm-rules-run': f12,
  'cvr-customer': f13,
  'cvr-lookup': f14,
  'delivery-read': f15,
  'weigh-read': fW1,
  'gate': fGate,
  'economic': f16,
  'gauge-read': f17,
  'invite-signup': f18,
  'lab-read': f19,
  'lead-notify': f20,
  'overenskomst-read': f21,
  'plan-extend': f22,
  'push-notify': f23,
  'resend-webhook': f24,
  'sa-admin-access': f25,
  'sa-admin-email': f26,
  'sa-enter-company': f27,
  'send-mail': f28,
  'site': f29,
  'super-notify': f30,
  'time-remind': f31,
  'voice-transcribe': f32
};

const CRONS = {
  '* * * * *': 'conv-sweep',
  '0 13-16 * * MON-FRI': 'time-remind',
  '15 1 * * *': 'plan-extend',
  '30 2 * * *': 'crm-leadnightly',
  '0 * * * *': 'crm-rules-run',
};

function loadEnv(env) {
  for (const [k, v] of Object.entries(env || {})) if (typeof v === 'string') process.env[k] = v;
}

function withNetlifyHeaders(req, url) {
  const h = new Headers(req.headers);
  const ip = req.headers.get('cf-connecting-ip');
  if (ip) h.set('x-nf-client-connection-ip', ip);
  return new Request(url.toString(), { method: req.method, headers: h, body: req.body, redirect: 'manual', duplex: 'half' });
}

async function runFn(name, req, url) {
  const mod = FN[name];
  if (!mod || typeof mod.default !== 'function') return new Response('Not found', { status: 404 });
  try {
    const res = await mod.default(withNetlifyHeaders(req, url), {});
    return res instanceof Response ? res : new Response(null, { status: 204 });
  } catch (e) {
    console.error(name, e && e.stack || e);
    return new Response(JSON.stringify({ error: 'server' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

// Sikkerheds-headere på alle svar (krav fra store kunder og offentlige bygherrer).
// Kamera, mikrofon og GPS er tilladt for UniSjak selv (KS-foto, tale, sag via GPS), men ikke for indlejrede fremmede sider.
const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(self), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};
function secure(res) {
  if (!res || res.status === 101) return res;
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) if (!out.headers.has(k)) out.headers.set(k, v);
  return out;
}

const DOWNLOADS = { '/download/UniTegn-Setup.exe': 'UniTegn-Setup.exe?download=UniTegn-Setup.exe', '/download/version.json': 'unitegn-version.json' };

export default {
  async fetch(req, env, ctx) {
    return secure(await route(req, env, ctx));
  },
  async scheduled(event, env, ctx) {
    loadEnv(env);
    if (env.CRON_ENABLED !== '1') return;
    const name = CRONS[event.cron];
    if (!name) { console.warn('ukendt cron', event.cron); return; }
    ctx.waitUntil(Promise.resolve(FN[name].default()).catch(e => console.error(name, e && e.message)));
  },
};

async function route(req, env, ctx) {
    loadEnv(env);
    const url = new URL(req.url);
    const p = url.pathname;
    const m = p.match(/^\/\.netlify\/functions\/([a-z0-9-]+)\/?$/);
    if (m) return runFn(m[1], req, url);
    if (p.startsWith('/kalender/')) { url.searchParams.set('t', p.slice('/kalender/'.length)); return runFn('cal', req, url); }
    if (p.startsWith('/s/')) { url.searchParams.set('p', p.slice(3)); return runFn('site', req, url); }
    if (DOWNLOADS[p]) {   // programmer hentes fra Supabase-mappen "downloads", men brugeren ser kun unisjak.dk
      const r = await fetch(env.SUPABASE_URL + '/storage/v1/object/public/downloads/' + DOWNLOADS[p], { cf: { cacheTtl: 60 } });
      return new Response(r.body, { status: r.status, headers: r.headers });
    }
    return env.ASSETS.fetch(req);
}
