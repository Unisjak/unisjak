// Offline-test: KS-punkt med billede og timer oprettes uden net, appen genstartes uden net, og alt sendes, når nettet kommer tilbage.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
let FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const rp = (a, b) => { if (!FAKE.includes(a)) throw new Error('mangler i fake: ' + a); FAKE = FAKE.replace(a, b); };
const NETERR = "{data:null,error:{message:'TypeError: Failed to fetch'}}";
rp("then(res,rej){ try{ res(run()); }", "then(res,rej){ try{ res(window.__net===false ? " + NETERR + " : run()); }");
rp("upload:async()=>({error:null})", "upload:async(p,b)=>{ if(window.__net===false) return {error:{message:'Failed to fetch'}}; (window.__uploads=window.__uploads||[]).push(p); return {error:null}; }");
rp("createSignedUrls:async(paths)=>(", "createSignedUrls:async(paths)=>window.__net===false?{data:null,error:{message:'Failed to fetch'}}:(");
rp("updateUser:async()=>({error:null})", "refreshSession:async()=>({data:{session},error:null}), updateUser:async()=>({error:null})");
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}}';
const URL_ = 'file:///home/claude/unisjak/index.html';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = [], res = [];
  const check = (n, ok, x) => { res.push([n, !!ok, x]); };
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto(URL_); await p.addStyleTag({ content: CSS });
  await p.evaluate(() => showScreen('auth')); await p.fill('#login-email', 'morten@test.dk'); await p.fill('#login-password', 'testtest1'); await p.click('#btn-login');
  await p.waitForTimeout(2500);
  check('logget ind', await p.isVisible('#app-root'));
  const snap = await p.evaluate(async () => { const s = await offGet('kv', 'snap'); return s && s.data && s.data.projects && s.data.projects.length; });
  check('lokal kopi gemt', snap === 1, snap);

  // ---- offline ----
  await ctx.setOffline(true); await p.evaluate(() => { window.__net = false; });
  await p.waitForTimeout(200);
  await p.evaluate(async () => {
    $('timer-date-input').value = fmtDate(new Date()); $('timer-start').value = '07:00'; $('timer-end').value = '15:00'; $('timer-pause').value = '30'; $('timer-notes').value = 'Offline-timer';
    S.editTimerId = null; await saveTimerEntry(document.createElement('button'));
    activeKind = 'ks'; $('pf-cat').value = KS_CATS[0]; $('photo-note-text').value = 'Offline-punkt';
    tempShots = [{ blob: new Blob([new Uint8Array(2000)], { type: 'image/jpeg' }), url: URL.createObjectURL(new Blob(['x'])) }];
    await savePhotoEntry(document.createElement('button'));
  });
  await p.waitForTimeout(300);
  const q = await p.evaluate(async () => { const o = await offAll('outbox'); return { n: o.length, kinds: o.map(i => i.kind).sort().join(','), bar: $('off-bar') && $('off-bar').textContent, pend: S.photos.filter(x => x._pending).length, tpend: S.time.filter(x => x._pending).length, url: Object.values(S.urls).some(u => /^blob:/.test(u.url)) }; });
  check('2 ændringer i køen', q.n === 2 && q.kinds === 'photo,time', JSON.stringify(q));
  check('vises lokalt som ventende', q.pend === 1 && q.tpend === 1 && q.url);
  check('offline-markering vises', /Offline/.test(q.bar || ''), q.bar);
  check('intet gik til databasen', await p.evaluate(() => window.__db.photo_entries.length + window.__db.time_entries.length) === 0);

  // ---- genstart uden net ----
  await p.evaluate(() => localStorage.setItem('sb-klxmtnjxmpnppdqdoxdd-auth-token', JSON.stringify({ user: { id: 'u-formand', email: 'morten@test.dk', user_metadata: {} }, access_token: 'x', refresh_token: 'r' })));
  await p.reload(); await p.addStyleTag({ content: CSS }); await p.waitForTimeout(1500);
  const o2 = await p.evaluate(() => ({ app: !document.getElementById('app-root').classList.contains('hidden'), off: S.offline, proj: S.projects.length, pend: S.photos.filter(x => x._pending).length, bar: $('off-bar') && $('off-bar').textContent, prof: S.profile && S.profile.full_name }));
  check('appen åbner uden net med data', o2.app && o2.off && o2.proj === 1 && o2.prof === 'Morten Formand', JSON.stringify(o2));
  check('ventende punkt vises efter genstart', o2.pend === 1, JSON.stringify(o2));
  check('banner: 2 venter', /2 venter/.test(o2.bar || ''), o2.bar);

  // ---- online igen ----
  await ctx.setOffline(false); await p.evaluate(() => { window.__net = true; });
  await p.waitForTimeout(2500);
  const o3 = await p.evaluate(async () => ({ ph: window.__db.photo_entries.length, tm: window.__db.time_entries.length, ob: (await offAll('outbox')).length, off: S.offline, pend: S.photos.filter(x => x._pending).length + S.time.filter(x => x._pending).length, bar: $('off-bar').style.display, up: (window.__uploads || []).length, note: window.__db.photo_entries[0] && window.__db.photo_entries[0].note, id: window.__db.photo_entries[0] && window.__db.photo_entries[0].id }));
  check('alt sendt til databasen', o3.ph === 1 && o3.tm === 1 && o3.up === 1, JSON.stringify(o3));
  check('køen er tom og banner skjult', o3.ob === 0 && o3.bar === 'none' && !o3.off, JSON.stringify(o3));
  check('ingen ventende rækker tilbage', o3.pend === 0, JSON.stringify(o3));
  check('ingen sidefejl', errs.length === 0, errs.join(' | '));
  res.forEach(r => console.log((r[1] ? 'OK   ' : 'FEJL ') + r[0] + (r[1] ? '' : '  -> ' + r[2])));
  console.log(res.every(r => r[1]) ? 'ALT OK' : 'FEJL FUNDET');
  await b.close();
})();
