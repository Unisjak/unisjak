// Netlify Function: send-mail  (kalder Resend – nøglen ligger kun på serveren)
// Handlinger:  test (sender til dig selv) · invite (invitation på medarbejderens sprog) · report (PDF/CSV til bygherre m.fl.)
// Miljøvariabler i Netlify:
//   RESEND_API_KEY                      (afsender er fast: UniSjak <noreply@unisjak.dk>, svar går til hej@unisjak.dk)
//   SUPABASE_URL, SUPABASE_ANON_KEY     (samme værdier som i appen – bruges til at kontrollere, hvem der kalder)
//   SITE_URL                            (valgfri, standard https://unisjak.dk)
// Kun indloggede, aktive admins/projektchefer/projektledere (og superadmin til nye kunders første admin) kan sende. Invitationer kan kun sendes til en e-mail, der har en åben invitation i firmaet.

import { FROM_SYSTEM, REPLY_MAIN } from './_lib/crm-auth.mjs';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const EMAIL = /^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;]+$/;
const LANGS = ['da', 'en', 'de', 'sv', 'nb', 'cs', 'pl', 'ro', 'lt', 'uk'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s, n) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, n);

// Enkel begrænsning pr. bruger (pr. kørende instans – et ekstra værn ud over Resends egne grænser)
const hits = new Map();
function limited(uid, max = 40) {
  const now = Date.now(), arr = (hits.get(uid) || []).filter(t => now - t < 3600_000);
  if (arr.length >= max) { hits.set(uid, arr); return true; }
  arr.push(now); hits.set(uid, arr); return false;
}

const T = {
  da: { subj: (c) => `Du er inviteret til ${c} i UniSjak`, hi: n => `Hej ${n},`, body: (w, c) => `${w} har inviteret dig til ${c} i UniSjak – appen til timer, kvalitetssikring, planlægning og opgaver.`, how: e => `Opret en konto med præcis denne e-mail: ${e}. Så kommer du automatisk ind i virksomheden.`, btn: 'Opret konto', vid: 'Se på 30 sekunder, hvordan du får appen på din hjemmeskærm.', vbtn: 'Se videoen', foot: 'Hvis du ikke forventede denne mail, kan du blot ignorere den.', tsubj: 'Testmail fra UniSjak', tbody: 'Din mailopsætning virker. Invitationer og rapporter sendes fra denne adresse.' },
  en: { subj: (c) => `You're invited to ${c} on UniSjak`, hi: n => `Hi ${n},`, body: (w, c) => `${w} has invited you to ${c} on UniSjak – the app for hours, quality assurance, planning and tasks.`, how: e => `Create an account with exactly this e-mail: ${e}. You will then join the company automatically.`, btn: 'Create account', vid: 'Watch how to add the app to your home screen (30 sec).', vbtn: 'Watch the video', foot: "If you weren't expecting this e-mail, you can simply ignore it.", tsubj: 'Test e-mail from UniSjak', tbody: 'Your e-mail setup works. Invitations and reports are sent from this address.' },
  cs: { subj: (c) => `Pozvánka do ${c} v UniSjak`, hi: n => `Ahoj ${n},`, body: (w, c) => `${w} vás pozval(a) do ${c} v aplikaci UniSjak – pro hodiny, směny, plánování a úkoly.`, how: e => `Vytvořte si účet přesně s tímto e-mailem: ${e}. Poté se automaticky připojíte k firmě.`, btn: 'Vytvořit účet', vid: 'Podívejte se, jak si přidat aplikaci na plochu telefonu (30 s).', vbtn: 'Přehrát video', foot: 'Pokud jste tento e-mail nečekali, jednoduše ho ignorujte.', tsubj: 'Testovací e-mail z UniSjak', tbody: 'Nastavení e-mailu funguje. Pozvánky a zprávy se odesílají z této adresy.' },
  pl: { subj: (c) => `Zaproszenie do ${c} w UniSjak`, hi: n => `Cześć ${n},`, body: (w, c) => `${w} zaprasza Cię do ${c} w aplikacji UniSjak – do godzin pracy, zmian, planowania i zadań.`, how: e => `Załóż konto dokładnie z tym adresem e-mail: ${e}. Wtedy automatycznie dołączysz do firmy.`, btn: 'Załóż konto', vid: 'Zobacz, jak dodać aplikację do ekranu głównego telefonu (30 s).', vbtn: 'Obejrzyj film', foot: 'Jeśli nie spodziewałeś(aś) się tej wiadomości, po prostu ją zignoruj.', tsubj: 'Testowa wiadomość z UniSjak', tbody: 'Konfiguracja poczty działa. Zaproszenia i raporty są wysyłane z tego adresu.' },
  ro: { subj: (c) => `Ești invitat(ă) la ${c} în UniSjak`, hi: n => `Salut ${n},`, body: (w, c) => `${w} te-a invitat la ${c} în UniSjak – aplicația pentru ore, ture, planificare și sarcini.`, how: e => `Creează un cont cu exact această adresă de e-mail: ${e}. Apoi vei intra automat în companie.`, btn: 'Creează cont', vid: 'Vezi cum adaugi aplicația pe ecranul principal al telefonului (30 de secunde).', vbtn: 'Vezi videoclipul', foot: 'Dacă nu te așteptai la acest e-mail, îl poți ignora.', tsubj: 'E-mail de test de la UniSjak', tbody: 'Configurarea e-mailului funcționează. Invitațiile și rapoartele sunt trimise de la această adresă.' },
  lt: { subj: (c) => `Esate pakviesti į ${c} programoje UniSjak`, hi: n => `Sveiki, ${n},`, body: (w, c) => `${w} pakvietė jus į ${c} programoje UniSjak – skirtoje valandoms, pamainoms, planavimui ir užduotims.`, how: e => `Susikurkite paskyrą tiksliai su šiuo el. paštu: ${e}. Tada automatiškai prisijungsite prie įmonės.`, btn: 'Sukurti paskyrą', vid: 'Pažiūrėkite, kaip pridėti programą prie telefono pagrindinio ekrano (30 sek.).', vbtn: 'Žiūrėti vaizdo įrašą', foot: 'Jei šio laiško nelaukėte, tiesiog jo nepaisykite.', tsubj: 'UniSjak bandomasis laiškas', tbody: 'El. pašto nustatymai veikia. Kvietimai ir ataskaitos siunčiami iš šio adreso.' },
  uk: { subj: (c) => `Вас запрошено до ${c} в UniSjak`, hi: n => `Привіт, ${n},`, body: (w, c) => `${w} запрошує вас до ${c} в UniSjak – застосунку для обліку годин, змін, планування та завдань.`, how: e => `Створіть обліковий запис саме з цією е-поштою: ${e}. Тоді ви автоматично потрапите до компанії.`, btn: 'Створити обліковий запис', vid: 'Подивіться, як додати застосунок на головний екран телефону (30 с).', vbtn: 'Дивитися відео', foot: 'Якщо ви не очікували цього листа, просто проігноруйте його.', tsubj: 'Тестовий лист від UniSjak', tbody: 'Налаштування пошти працює. Запрошення та звіти надсилаються з цієї адреси.' },
  de: { subj: (c) => `Du bist zu ${c} in UniSjak eingeladen`, hi: n => `Hallo ${n},`, body: (w, c) => `${w} hat dich zu ${c} in UniSjak eingeladen – der App für Stunden, Qualitätssicherung, Planung und Aufgaben.`, how: e => `Erstelle ein Konto mit genau dieser E-Mail: ${e}. Dann kommst du automatisch ins Unternehmen.`, btn: 'Konto erstellen', vid: 'Sieh in 30 Sekunden, wie du die App auf deinen Startbildschirm holst.', vbtn: 'Video ansehen', foot: 'Wenn du diese E-Mail nicht erwartet hast, kannst du sie einfach ignorieren.', tsubj: 'Test-E-Mail von UniSjak', tbody: 'Deine E-Mail-Einrichtung funktioniert. Einladungen und Berichte werden von dieser Adresse gesendet.' },
  sv: { subj: (c) => `Du är inbjuden till ${c} i UniSjak`, hi: n => `Hej ${n},`, body: (w, c) => `${w} har bjudit in dig till ${c} i UniSjak – appen för tid, kvalitetssäkring, planering och uppgifter.`, how: e => `Skapa ett konto med exakt denna e-post: ${e}. Då kommer du automatiskt in i företaget.`, btn: 'Skapa konto', vid: 'Se på 30 sekunder hur du får appen på hemskärmen.', vbtn: 'Se videon', foot: 'Om du inte väntade dig detta mejl kan du bara ignorera det.', tsubj: 'Testmejl från UniSjak', tbody: 'Din e-postinställning fungerar. Inbjudningar och rapporter skickas från denna adress.' },
  nb: { subj: (c) => `Du er invitert til ${c} i UniSjak`, hi: n => `Hei ${n},`, body: (w, c) => `${w} har invitert deg til ${c} i UniSjak – appen for timer, kvalitetssikring, planlegging og oppgaver.`, how: e => `Opprett en konto med nøyaktig denne e-posten: ${e}. Da kommer du automatisk inn i firmaet.`, btn: 'Opprett konto', vid: 'Se på 30 sekunder hvordan du får appen på hjemskjermen.', vbtn: 'Se videoen', foot: 'Hvis du ikke ventet denne e-posten, kan du bare se bort fra den.', tsubj: 'Testmelding fra UniSjak', tbody: 'E-postoppsettet ditt virker. Invitasjoner og rapporter sendes fra denne adressen.' }
};

function shell(inner, siteUrl) {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f2;font-family:Arial,Helvetica,sans-serif;color:#1c1917"><div style="max-width:520px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:14px;padding:28px;border:1px solid #e7e5e4"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:18px"><tr><td style="padding-right:10px"><img src="${esc(siteUrl)}/mail-logo.png" width="40" height="41" alt="UniSjak" style="display:block;border:0"></td><td style="font-size:22px;font-weight:800">Uni<span style="color:#ea580c">Sjak</span></td></tr></table>${inner}</div><p style="font-size:11px;color:#78716c;text-align:center;margin-top:14px">UniSjak · <a href="${esc(siteUrl)}" style="color:#78716c">${esc(siteUrl.replace(/^https?:\/\//, ''))}</a></p></div></body></html>`;
}
const btnHtml = (href, label) => `<p style="margin:22px 0"><a href="${esc(href)}" style="background:#ea580c;color:#fff;text-decoration:none;font-weight:800;padding:14px 22px;border-radius:10px;display:inline-block">${esc(label)}</a></p>`;

const guideHtml = (href, t) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;border:1px solid #e7e3da;border-radius:12px"><tr><td width="112" style="padding:12px"><a href="${esc(href)}"><img src="${esc(href.replace('/kom-i-gang', '/media/kom-i-gang-mail.jpg'))}" width="96" alt="${esc(t.vbtn)}" style="display:block;border:0;border-radius:12px;width:96px;height:auto"></a></td><td style="padding:12px 12px 12px 0;font-size:14px;line-height:1.5;color:#1c1917;vertical-align:middle">${esc(t.vid)}<br><a href="${esc(href)}" style="color:#ea580c;font-weight:800;text-decoration:none">&#9654; ${esc(t.vbtn)}</a></td></tr></table>`;

async function resend(env, payload) {
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: FROM_SYSTEM, reply_to: REPLY_MAIN, ...payload }) });
  if (!r.ok) { let d = ''; try { d = (await r.text()).slice(0, 300); } catch { /* ignore */ } console.error('Resend', r.status, d); return false; }
  return true;
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const env = process.env;
  if (!env.RESEND_API_KEY || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return json({ error: 'not configured' }, 500);
  const siteUrl = (env.SITE_URL || 'https://unisjak.dk').replace(/\/+$/, '');
  const base = env.SUPABASE_URL.replace(/\/+$/, '');

  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  const H = { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token };
  let user;
  try { const r = await fetch(base + '/auth/v1/user', { headers: H }); if (!r.ok) return json({ error: 'unauthorized' }, 401); user = await r.json(); } catch { return json({ error: 'auth' }, 502); }
  if (!user?.id || !user.email) return json({ error: 'unauthorized' }, 401);

  const rest = async (path) => { const r = await fetch(base + '/rest/v1/' + path, { headers: H }); if (!r.ok) return null; return r.json(); };
  const prof = (await rest(`profiles?id=eq.${encodeURIComponent(user.id)}&select=role,active,company_id,full_name,is_superadmin`))?.[0];
  const isSuper = !!(prof && prof.active && prof.is_superadmin === true);
  if (!prof || !prof.active || (!isSuper && prof.role !== 'admin' && prof.role !== 'projektchef' && prof.role !== 'projektleder')) return json({ error: 'forbidden' }, 403);
  if (limited(user.id)) return json({ error: 'limit' }, 429);

  let b; try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const lang = LANGS.includes(b.lang) ? b.lang : 'da', t = T[lang];
  const who = clean(prof.full_name, 80) || 'UniSjak';

  try {
    if (b.action === 'test') {
      const html = shell(`<p style="font-size:15px">${esc(t.tbody)}</p>`, siteUrl);
      const ok = await resend(env, { to: [user.email], subject: t.tsubj, text: t.tbody, html });
      return ok ? json({ ok: true, to: user.email }) : json({ error: 'upstream' }, 502);
    }

    if (b.action === 'invite') {
      const email = clean(b.email, 120).toLowerCase();
      if (!EMAIL.test(email)) return json({ error: 'to' }, 400);
      let inv = (await rest(`invitations?email=eq.${encodeURIComponent(email)}&accepted_at=is.null&company_id=eq.${encodeURIComponent(prof.company_id)}&select=id,full_name,role,expires_at`))?.[0];
      let company = '';
      if (inv) {
        const co = (await rest(`companies?id=eq.${encodeURIComponent(prof.company_id)}&select=name`))?.[0];
        company = clean(co?.name, 80);
      } else if (isSuper) {
        // superadmin: invitation til en andens virksomhed hentes via en funktion, som databasen kun giver til superadmin
        try {
          const r = await fetch(base + '/rest/v1/rpc/sa_invitation', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_email: email }) });
          const rows = r.ok ? await r.json() : [];
          if (rows?.[0]) { inv = rows[0]; company = clean(rows[0].company_name, 80); }
        } catch { /* ignore */ }
      }
      if (!inv || new Date(inv.expires_at) < new Date()) return json({ error: 'no invitation' }, 404);
      company = company || 'UniSjak';
      const name = clean(inv.full_name, 80);
      const guide = siteUrl + '/kom-i-gang';
      const link = (inv.id && /^[0-9a-f-]{36}$/i.test(String(inv.id))) ? siteUrl + '/?inv=' + inv.id : siteUrl;   // linket kender invitationen, så tilmeldingen er forudfyldt
      const text = `${t.hi(name)}\n\n${t.body(who, company)}\n\n${t.how(email)}\n${link}\n\n${t.vid}\n${guide}\n\n${t.foot}`;
      const html = shell(`<p style="font-size:16px;font-weight:700">${esc(t.hi(name))}</p><p style="font-size:15px;line-height:1.5">${esc(t.body(who, company))}</p><p style="font-size:15px;line-height:1.5">${esc(t.how(email))}</p>${btnHtml(link, t.btn)}${guideHtml(guide, t)}<p style="font-size:12px;color:#78716c">${esc(t.foot)}</p>`, siteUrl);
      const ok = await resend(env, { to: [email], subject: t.subj(company), text, html, reply_to: user.email });
      return ok ? json({ ok: true }) : json({ error: 'upstream' }, 502);
    }

    if (b.action === 'report') {
      const to = clean(b.to, 120).toLowerCase();
      const subject = clean(b.subject, 150), message = String(b.message || '').slice(0, 2000);
      const filename = String(b.filename || '').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80);
      const mime = String(b.mime || ''), content = String(b.content_base64 || '');
      if (!EMAIL.test(to)) return json({ error: 'to' }, 400);
      if (!subject || !filename) return json({ error: 'input' }, 400);
      if (!['application/pdf', 'text/csv'].includes(mime)) return json({ error: 'mime' }, 400);
      if (!/^[A-Za-z0-9+/=]+$/.test(content) || content.length < 20 || content.length > 6_000_000) return json({ error: 'size' }, 400);
      const co = (await rest(`companies?id=eq.${encodeURIComponent(prof.company_id)}&select=name`))?.[0];
      const sig = `—\nSendt fra UniSjak af ${who}${co?.name ? ' (' + clean(co.name, 80) + ')' : ''}.`;
      const text = (message ? message + '\n\n' : '') + sig;
      const html = shell(`${message ? `<p style="font-size:15px;line-height:1.5;white-space:pre-wrap">${esc(message)}</p>` : ''}<p style="font-size:13px;color:#78716c">${esc(sig.replace('—\n', ''))}</p>`, siteUrl);
      const ok = await resend(env, { to: [to], subject, text, html, reply_to: user.email, attachments: [{ filename, content }] });
      return ok ? json({ ok: true }) : json({ error: 'upstream' }, 502);
    }
    return json({ error: 'action' }, 400);
  } catch (e) { console.error(e); return json({ error: 'failed' }, 502); }
};
