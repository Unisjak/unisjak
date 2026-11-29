// Tests af Beskedcentralens serverdel: rensning af indgående mail, autosvar, udgående mail og afsendelseskø.
import { stripReply, isAutoReply, authOk, buildMail, processQueue, replyAddr } from '../netlify/functions/_lib/conv.mjs';
import { ingestConv } from '../netlify/functions/resend-webhook.mjs';

const res = []; const ok = (n, c, x) => res.push({ n, ok: !!c, x });

/* ---- stripReply ---- */
ok('Gmail engelsk: citat fjernes', stripReply('Det er fint, tak.\n\nOn Sat, 28 Nov 2026 at 17:02, Morten <morten@unisjak.dk> wrote:\n> Hej\n> hvad siger I?') === 'Det er fint, tak.');
ok('Gmail brudt over to linjer', stripReply('Aftalt.\n\nOn Sat, 28 Nov 2026 at 17:02, Morten Kampmann Jacobsen\n<morten@unisjak.dk> wrote:\n> Hej') === 'Aftalt.');
ok('dansk: "Den … skrev …"', stripReply('Ja, det passer.\n\nDen lør. 28. nov. 2026 kl. 17.02 skrev Morten <morten@unisjak.dk>:\n> Hej') === 'Ja, det passer.');
ok('Outlook-blok (Fra/Sendt) fjernes', stripReply('Se vedhæftet.\n\nFra: Morten <morten@unisjak.dk>\nSendt: 28. november 2026 17:02\nTil: Hans\nEmne: Test\n\nHej') === 'Se vedhæftet.');
ok('Original Message-streg', stripReply('Svar her\n-----Original Message-----\nFrom: x') === 'Svar her');
ok('signaturstreg "-- " fjernes', stripReply('Tak\n-- \nHans Christian\nTlf 12345678') === 'Tak');
ok('"Sendt fra min iPhone" fjernes', stripReply('Kører i morgen.\n\nSendt fra min iPhone') === 'Kører i morgen.');
ok('rene citatlinjer stopper', stripReply('Fint\n> gammelt\n> mere') === 'Fint');
ok('aldrig tom: kun citat → original bevares', stripReply('> kun citat').length > 0);
ok('flere afsnit bevares', stripReply('Linje 1\n\nLinje 2\n\nLinje 3') === 'Linje 1\n\nLinje 2\n\nLinje 3');
ok('"on" midt i en sætning er ikke et citat', stripReply('Vi mødes on Monday, he said it wrote: noget\nVidere') === 'Vi mødes on Monday, he said it wrote: noget\nVidere');

/* ---- autosvar ---- */
const hd = o => Object.entries(o).map(([name, value]) => ({ name, value }));
ok('Auto-Submitted → autosvar', isAutoReply({ subject: 'Re: x', from: 'a@b.dk', headers: hd({ 'Auto-Submitted': 'auto-replied' }) }));
ok('Auto-Submitted: no → ikke autosvar', !isAutoReply({ subject: 'Re: x', from: 'a@b.dk', headers: hd({ 'Auto-Submitted': 'no' }) }));
ok('Precedence: bulk', isAutoReply({ subject: 'x', from: 'a@b.dk', headers: { Precedence: 'bulk' } }));
ok('emne "Automatisk svar:"', isAutoReply({ subject: 'Automatisk svar: ferie', from: 'a@b.dk', headers: [] }));
ok('emne "Out of Office"', isAutoReply({ subject: 'Out of Office: x', from: 'a@b.dk', headers: [] }));
ok('MAILER-DAEMON', isAutoReply({ subject: 'x', from: 'MAILER-DAEMON@x.dk', headers: [] }));
ok('vores egen noreply@ ignoreres (løkke)', isAutoReply({ subject: 'x', from: 'noreply@unisjak.dk', headers: [] }));
ok('almindelig mail er ikke autosvar', !isAutoReply({ subject: 'Re: Tegning', from: 'hans@vd.dk', headers: hd({ 'Message-ID': '<1>' }) }));

/* ---- SPF/DKIM ---- */
ok('ingen Authentication-Results → ok', authOk(hd({ X: 'y' })) === true);
ok('dkim=pass → ok', authOk(hd({ 'Authentication-Results': 'mx; dkim=pass header.d=gmail.com; spf=pass' })) === true);
ok('kun spf=pass → ok', authOk(hd({ 'Authentication-Results': 'mx; dkim=none; spf=pass' })) === true);
ok('dmarc=fail → afvises', authOk(hd({ 'Authentication-Results': 'mx; dkim=pass; dmarc=fail' })) === false);
ok('alt fejler → afvises', authOk(hd({ 'Authentication-Results': 'mx; dkim=fail; spf=fail' })) === false);

/* ---- udgående mail ---- */
const T = '11111111-2222-3333-4444-555555555555';
const row = { thread_id: T, user_id: null, email: 'hans@vd.dk', name: 'Hans', subject: 'Tegning rev. C', project: 'E45 Kolding', company: 'Munck', sender: 'Morten', created_at: '2026-11-29T10:00:00Z' };
const m1 = { sender: 'Morten', body: 'Her er <b>tegningen</b>', kind: 'tekst', attachments: [{ name: 'tegning.pdf', path: 'x' }], created_at: '2026-11-29T10:00:00Z' };
const mail = buildMail({}, { row, msgs: [m1], files: [{ filename: 'tegning.pdf', content: 'QQ==' }] });
ok('afsender viser navn + via UniSjak, fra noreply@', /^Morten via UniSjak <noreply@unisjak\.dk>$/.test(mail.from), mail.from);
ok('Reply-To er samtalens adresse', mail.reply_to === 'Munck <k-11111111222233334444555555555555@svar.unisjak.dk>', mail.reply_to);
ok('emne = samtalens emne', mail.subject === 'Tegning rev. C');
ok('HTML escaper brugertekst', mail.html.includes('&lt;b&gt;tegningen&lt;/b&gt;') && !mail.html.includes('<b>tegningen</b>'));
ok('ekstern uden konto: INGEN "Åbn i UniSjak"-knap', !mail.html.includes('Åbn i UniSjak') && !mail.text.includes('/?t='));
ok('bilag vedhæftes + nævnes', mail.attachments && mail.attachments.length === 1 && mail.text.includes('tegning.pdf'));
const mailAcc = buildMail({}, { row: { ...row, user_id: 'u1' }, msgs: [m1], files: [] });
ok('bygherre med konto: dybt link til samtalen', mailAcc.html.includes('https://unisjak.dk/?t=' + T) && mailAcc.text.includes('?t=' + T));
ok('replyAddr bruger REPLY_DOMAIN', replyAddr({ REPLY_DOMAIN: 'svar.example.dk' }, T, 'X').endsWith('@svar.example.dk>'));

/* ---- processQueue ---- */
function fake(rowsDetail) {
  const calls = { done: [], push: [], mail: [], del: 0 };
  const rpc = async (fn, a) => {
    if (fn === 'conv_claim') return { ok: true, data: rowsDetail.map(r => ({ id: r.id })) };
    if (fn === 'conv_queue_detail') return { ok: true, data: rowsDetail };
    if (fn === 'conv_done') { calls.done.push([a.p_id, a.p_error]); return { ok: true, data: null }; }
    return { ok: false };
  };
  const fetchF = async (u, o = {}) => {
    u = String(u);
    if (u.includes('/push_subscriptions?user_id=')) return new Response(JSON.stringify([{ id: 's1', endpoint: 'https://push/1', p256dh: 'a', auth: 'b' }]), { status: 200 });
    if (u.includes('/storage/v1/object/conv-files/')) return new Response(Buffer.from('PDFDATA'), { status: 200 });
    if (u.startsWith('https://api.resend.com/emails')) { calls.mail.push(JSON.parse(o.body)); return new Response(JSON.stringify({ id: 'r1' }), { status: 200 }); }
    return new Response('{}', { status: 200 });
  };
  const send = async (sub, payload) => { calls.push.push(payload); return { ok: true }; };
  return { calls, deps: { rpc, fetch: fetchF, send } };
}
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'q', RESEND_API_KEY: 'rk' };
const base = { thread_id: T, subject: 'Tegning rev. C', company: 'Munck', project: 'E45', thread_channel: 'ekstern', created_at: '2026-11-29T10:00:00Z', attachments: [], deleted: false };
{
  const rows = [
    { ...base, id: 'q1', channel: 'push', user_id: 'u1', sender: 'Hans', body: 'Godkendt', kind: 'beslutning' },
    { ...base, id: 'q2', channel: 'mail', email: 'r@x.dk', sender: 'Morten', body: 'Første', created_at: '2026-11-29T10:00:00Z', message_id: 'm1' },
    { ...base, id: 'q3', channel: 'mail', email: 'r@x.dk', sender: 'Morten', body: 'Anden', created_at: '2026-11-29T10:01:00Z', message_id: 'm2', attachments: [{ path: 'c/t/a.pdf', name: 'a.pdf' }] },
    { ...base, id: 'q4', channel: 'mail', user_id: 'u9', email: 'g@vd.dk', sender: 'Morten', body: 'Til dig', created_at: '2026-11-29T10:02:00Z' },
    { ...base, id: 'q5', channel: 'mail', email: 'slettet@x.dk', sender: 'Morten', body: '', deleted: true }
  ];
  const { calls, deps } = fake(rows);
  const r = await processQueue(env, deps);
  ok('kø: 1 push sendt med dybt link', calls.push.length === 1 && calls.push[0].url === '/?t=' + T && /Hans: Godkendt/.test(calls.push[0].body), JSON.stringify(calls.push));
  ok('kø: to mails til samme modtager samles i ÉN mail', calls.mail.filter(m => m.to[0] === 'r@x.dk').length === 1 && /Første/.test(calls.mail.find(m => m.to[0] === 'r@x.dk').text) && /Anden/.test(calls.mail.find(m => m.to[0] === 'r@x.dk').text));
  ok('kø: bilag hentet og vedhæftet', (calls.mail.find(m => m.to[0] === 'r@x.dk').attachments || []).length === 1);
  ok('kø: slettet besked sender ingen mail', !calls.mail.some(m => m.to[0] === 'slettet@x.dk'));
  ok('kø: alle rækker markeres færdige uden fejl', calls.done.length === 5 && calls.done.every(d => !d[1]), JSON.stringify(calls.done));
  ok('kø: resultat tæller', r.push === 1 && r.mail === 2, JSON.stringify(r));
}
{ // Resend-fejl → rækken markeres med fejl (forsøges igen)
  const rows = [{ ...base, id: 'q1', channel: 'mail', email: 'r@x.dk', sender: 'M', body: 'x' }];
  const { calls, deps } = fake(rows);
  deps.fetch = async (u) => String(u).startsWith('https://api.resend.com') ? new Response('nope', { status: 500 }) : new Response('{}', { status: 200 });
  const r = await processQueue(env, deps);
  ok('Resend-fejl giver fejl-markering', r.failed === 1 && calls.done[0][1] && /Resend 500/.test(calls.done[0][1]), JSON.stringify(calls.done));
}
{ // ingen RESEND_API_KEY
  const rows = [{ ...base, id: 'q1', channel: 'mail', email: 'r@x.dk', sender: 'M', body: 'x' }];
  const { calls, deps } = fake(rows);
  await processQueue({ ...env, RESEND_API_KEY: '' }, deps);
  ok('manglende nøgle giver fejl-markering, ikke crash', /RESEND_API_KEY/.test(calls.done[0][1] || ''));
}
{ // tom kø
  const { deps } = fake([]);
  const r = await processQueue(env, deps);
  ok('tom kø: ingenting sker', r.claimed === 0);
}

/* ---- ingestConv (indgående mail → RPC) ---- */
{
  const calls = [];
  const rpc = async (fn, a) => { calls.push([fn, a]); if (fn === 'conv_ingest_mail') return { status: 'posted', message_id: 'mm' }; return { ok: true, data: [] }; };
  const get = async path => path.startsWith('conv_threads') ? [{ id: T, company_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', channel: 'ekstern' }] : [];
  const f = async (u, o = {}) => {
    u = String(u);
    if (u.includes('/emails/receiving/') && u.includes('/attachments/')) return new Response(JSON.stringify({ download_url: 'https://files.example/x' }), { status: 200 });
    if (u === 'https://files.example/x') return new Response(Buffer.alloc(20000, 1), { status: 200 });
    if (u.includes('/storage/v1/object/conv-files/')) return new Response('{}', { status: 200 });
    return new Response('{}', { status: 200 });
  };
  const args = (m, from = 'Hans <hans@vd.dk>') => ({ conv: T, m, d: { email_id: 'em1', attachments: [] }, from: 'hans@vd.dk', rpc, get, base: 'https://x.supabase.co', S: { apikey: 'k' } });
  const envI = { ...env, SUPABASE_URL: 'https://x.supabase.co' };
  let r = await ingestConv(envI, args({ from: 'Hans <hans@vd.dk>', subject: 'Re: Tegning', text: 'Godkendt.\n\nOn Sat, 28 Nov 2026 at 17:02, Morten wrote:\n> hej', headers: [], attachments: [{ id: 'a1', filename: 'svar.pdf', content_type: 'application/pdf', size: 20000 }] }), f);
  const c = calls.find(x => x[0] === 'conv_ingest_mail');
  ok('indgående: citat renset, navn udtrukket', c && c[1].p_body === 'Godkendt.' && c[1].p_name === 'Hans', JSON.stringify(c && c[1]));
  ok('indgående: bilag lagt i lager under <virksomhed>/<tråd>/', c && c[1].p_attach.length === 1 && c[1].p_attach[0].path.startsWith('cccccccc-cccc-cccc-cccc-cccccccccccc/' + T + '/') && c[1].p_attach[0].name === 'svar.pdf');
  ok('indgående: resend-id sendes med (dublet-værn)', c && c[1].p_resend === 'em1');
  calls.length = 0;
  r = await ingestConv(envI, args({ from: 'x', subject: 'Automatisk svar: ferie', text: 'Jeg er på ferie', headers: hd({ 'Auto-Submitted': 'auto-replied' }), attachments: [] }), f);
  ok('indgående: autosvar ignoreres uden at ramme databasen', r.status === 'ignored' && !calls.some(x => x[0] === 'conv_ingest_mail'));
  calls.length = 0;
  r = await ingestConv(envI, args({ from: 'x', subject: 'Re', text: 'Se bilag', headers: [], attachments: [{ id: 'a2', filename: 'virus.exe', content_type: 'application/x-msdownload', size: 5000 }, { id: 'a3', filename: 'logo.png', content_type: 'image/png', size: 3000 }, { id: 'a4', filename: 'sig.png', content_type: 'image/png', size: 90000, content_id: 'cid1' }] }), f);
  const c2 = calls.find(x => x[0] === 'conv_ingest_mail');
  ok('indgående: ukendt filtype afvises og nævnes i teksten', c2 && c2[1].p_attach.length === 0 && /virus\.exe/.test(c2[1].p_body) && /ikke medtages/.test(c2[1].p_body), JSON.stringify(c2 && c2[1].p_body));
  ok('indgående: små logoer og inline-billeder ignoreres stille', c2 && !/logo\.png|sig\.png/.test(c2[1].p_body));
  calls.length = 0;
  r = await ingestConv(envI, args({ from: 'x', subject: 'Re', text: '', headers: [], attachments: [] }), f);
  ok('indgående: tom mail ignoreres', r.status === 'ignored');
  const rr = await ingestConv(envI, { ...args({ from: 'x', subject: 'Re', text: 'hej', headers: [] }), get: async () => [] }, f);
  ok('indgående: ukendt samtale ignoreres', rr.status === 'ignored');
}

const bad = res.filter(r => !r.ok);
res.forEach(r => console.log((r.ok ? 'OK   ' : 'FEJL ') + r.n + (r.ok || !r.x ? '' : ' -> ' + r.x)));
console.log((res.length - bad.length) + '/' + res.length);
process.exit(bad.length ? 1 : 0);
