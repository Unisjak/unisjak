const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await (await b.newContext({ viewport: { width: 1366, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE });
    if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await page.goto('file:///home/claude/unisjak/index.html'); await page.addStyleTag({ content: CSS }); await page.waitForTimeout(200);
  await page.evaluate(() => lpGo('login')); await page.fill('#login-email', 'm@t.dk'); await page.fill('#login-password', 'testtest1'); await page.click('#btn-login'); await page.waitForTimeout(800);
  const out = await page.evaluate(async () => {
    const r = {}; const vis = id => !document.getElementById(id).classList.contains('hidden');
    const shown = (root, sel) => Array.from(document.querySelectorAll(root + ' ' + sel)).some(e => { let n = e; while (n && n.id !== 'pc-view-timers' && n.id !== 'tab-timer' && n !== document.body) { if (n.classList.contains('hidden')) return false; n = n.parentElement; } return true; });
    for (const role of ['admin', 'svend']) {
        S.profile.role = role; renderAll(); switchPcView('timers'); switchTab('timer'); renderTimerTab();
        r[role] = { pcExp: shown('#pc-view-timers', "[onclick*=\"openExport('timer')\"]"), mExp: shown('#tab-timer', "[onclick*=\"openExport('timer')\"]"), pcLon: shown('#pc-view-timers', "[onclick*=openPayExport]"), pcAbs: shown('#pc-view-timers', "[onclick*=openAbsence]"), pcSet: shown('#pc-view-timers', "#ot-btn-pc"), mLon: shown('#tab-timer', "[onclick*=openPayExport]"), mSet: shown('#tab-timer', "#ot-btn-m"), mApp: shown('#tab-timer', '#m-approvals-box') };
    }
    S.profile.role = 'svend'; otOpen(); r.svendModal = document.getElementById('modal-ot').classList.contains('hidden');
    return r; });
  console.log(JSON.stringify(out)); console.log('fejl', errs.join('|')||'ingen'); await b.close(); })();
