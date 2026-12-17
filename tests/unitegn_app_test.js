// UniTegn som eget program: program-tilstand, fil udefra, sagsvalg og knapper.  node tests/unitegn_app_test.js
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html?app=unitegn&ref=x'); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const o = { app: UT_APP, urlClean: !/app=/.test(location.search), refKept: /ref=x/.test(location.search) };
    showLanding(); o.auth = !document.getElementById('auth-screen').classList.contains('hidden');
    S.projects = [{ id: 'p1', name: 'E45 Kolding', status: 'aktiv' }, { id: 'p2', name: 'Vejle', status: 'aktiv' }]; S.currentProject = 'p1';
    o.sag = (utSagSelect().match(/<option/g) || []).length; o.sel = /value="p1" selected/.test(utSagSelect());
    let opened = 0; window.utOpen = () => { opened++; };
    S.started = false; utExternal(new File(['x'], 'tegning.txt')); o.badKept = !UT.inbox;
    utExternal(new File(['0'], 'Ledningsplan.DWG')); o.waits = !!UT.inbox && opened === 0;
    S.started = true; utAppBoot(); await new Promise(r => setTimeout(r, 400)); o.noAccess = opened === 0 && /ikke slået til/.test(document.getElementById('toast').textContent);
    o.box = /Klar til at åbne: Ledningsplan.DWG/.test(utInboxBox()) && /E45 Kolding/.test(utInboxBox());
    let imp = null; window.utImport = f => { imp = f.name; }; window.utListRender = () => {};
    utAct('ut-inbox', {}); o.imp = imp === 'Ledningsplan.DWG' && !UT.inbox;
    UT.inbox = new File(['0'], 'a.dxf'); utAct('ut-inbox-x', {}); o.cancel = !UT.inbox;
    return o;
  });
  console.log(JSON.stringify(r), errs);
  const ok = Object.values(r).every(v => v === true || v === 2) && !errs.length;
  console.log(ok ? '✔ UniTegn-program OK' : '✖ FEJL'); await b.close(); process.exit(ok ? 0 : 1);
})();
