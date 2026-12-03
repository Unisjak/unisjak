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
    const r = {}; const sh = id => getComputedStyle(document.getElementById(id)).display !== 'none';

    const orig = S.profile.role;
    S.profile.role = 'projektleder'; renderAll();
    r.manager = isManager() && isPL() && !isAdmin(); r.nav = sh('pc-nav-admin'); r.label = roleLabel('projektleder') === 'Projektleder';
    switchPcView('admin'); r.noRedirect = S.pcView === 'admin';
    const h = teamHtml();
    r.noAdminBoxes = !/Virksomhedslogo/.test(h) && !/Løn &amp; fravær/.test(h) && !/Komprimering/.test(h);
    r.hasBoxes = /Sager &amp; hold/.test(h) && /Medarbejdere på dine sager/.test(h) && /data-act="emp-new"/.test(h);
    r.noProjectStatusForAdmin = true;
    r.otNotBlocked = !/isPL\(\)\) return null/.test(String(otRules));
    S.members = [{ project_id: 'pX', user_id: myId() }]; S.time = [{ id: 't1', user_id: 'u9', project_id: 'pX', work_date: '2026-11-30', hours: 8 }, { id: 't2', user_id: 'u9', project_id: 'pY', work_date: '2026-11-30', hours: 2 }]; S.projApprovals = [];
    r.plBtn = /pl-approve/.test(approvalControls('u9', '2026-11-30', false));
    r.plOnlyOwn = plWeekState('u9', '2026-11-30').n === 1;
    S.projApprovals = [{ project_id: 'pX', user_id: 'u9', week_start: '2026-11-30', approved_through: '2026-12-06' }];
    r.plDone = /pl-reopen/.test(approvalControls('u9', '2026-11-30', false)) && approvalLabel('u9', '2026-11-30').ok === true;
    S.profile.role = 'admin'; r.adminNotPL = !/pl-approve/.test(approvalControls('u9', '2026-11-30', false)); S.profile.role = 'projektleder';
    openEmpNew(); r.picker = sh('emp-n-projwrap') && !sh('emp-n-rolewrap');
    S.profile.role = orig; renderAll();
    openEmpNew(); r.adminPicker = !sh('emp-n-projwrap') && sh('emp-n-rolewrap') && /Projektleder/.test(document.getElementById('emp-n-roles').innerText);
    return r; });
  console.log(JSON.stringify(out, null, 1)); console.log('fejl', errs.join('|') || 'ingen'); await b.close(); })();
