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
    // Hold & Indstillinger kun for admin
    r.adminNav = sh('pc-nav-admin'); const role = S.profile.role;
    S.profile.role = 'svend'; renderAll(); r.svendNoAdmin = !sh('pc-nav-admin'); switchPcView('admin'); r.redirect = S.pcView !== 'admin';
    S.profile.role = role; renderAll();
    // overarbejde
    r.offDefault = otRules() === null && otTxt({ ot50: 1, ot100: 1 }) === '';
    S.company.overtime_rules = { on: true, norm: 37, h50: 3 };
    const mon = '2026-11-23', d = n => { const x = new Date(2026, 10, 23 + n); return fmtDate(x); };
    const rows = [0, 1, 2, 3, 4].map(i => ({ user_id: 'u1', work_date: d(i), hours: 9 })).concat([{ user_id: 'u2', work_date: d(0), hours: 8 }]);
    let o = otCalc(rows, d(0), d(6));   // u1: 45 t => 8 over: 3x50, 5x100
    r.calc = Math.abs(o.by.u1.ot50 - 3) < 1e-9 && Math.abs(o.by.u1.ot100 - 5) < 1e-9 && !o.by.u2.ot50 && o.h === 53;
    o = otCalc([{ user_id: 'u1', work_date: d(3), hours: 10 }, { user_id: 'u1', work_date: d(4), hours: 10 }], d(3), d(6));   // delvis uge: norm 2/5*37=14,8 => 5,2 over
    r.partial = Math.abs(o.by.u1.ot50 - 3) < 1e-9 && Math.abs(o.by.u1.ot100 - 2.2) < 1e-9;
    r.txt = /50 % 3,0 t · 100 % 5,0 t/.test(otTxt(otCalc(rows, d(0), d(6)).by.u1));
    // KPI og lønperiode
    S.time = rows.map((x, i) => Object.assign({ id: 't' + i, company_id: S.company.id, project_id: null, start_time: '07:00', end_time: '16:00', notes: '' }, x));
    S.profiles = (S.profiles || []).concat([{ id: 'u1', full_name: 'Anna', active: true, role: 'svend' }, { id: 'u2', full_name: 'Bo', active: true, role: 'svend' }]);
    const orig = activeMonday; window.activeMonday = () => new Date(2026, 10, 23); try { renderKpis(); r.kpi = /50 % 3 t · 100 % 5 t/.test(document.getElementById('pc-kpi-ot').textContent) || document.getElementById('pc-kpi-ot').textContent; } catch (e) { r.kpi = 'ERR ' + e.message; }
    const cfg = otCfgHtml(); r.cfg = /Regn overarbejde ud/.test(cfg) && /data-act="ot-save"/.test(cfg);
    S.company.overtime_rules = null; renderKpis(); r.kpiOff = document.getElementById('pc-kpi-ot').classList.contains('hidden');
    return r; });
  console.log(JSON.stringify(out, null, 1)); console.log('fejl', errs.join('|')||'ingen'); await b.close(); })();
