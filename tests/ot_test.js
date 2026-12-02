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
    const d = n => fmtDate(new Date(2026, 10, 23 + n));
    const R0 = { on: true, basis: 'day', start: '07:00', end: '16:00', pause: 1, tiers: [{ h: 3, pct: 50 }, { h: null, pct: 100 }], weekend: 'tiers' };
    S.company.overtime_rules = R0; r.norm8 = otRules().dayNorm === 8;
    let o = otCalc([{ user_id: 'u1', work_date: d(0), hours: 12 }, { user_id: 'u1', work_date: d(1), hours: 7 }, { user_id: 'u2', work_date: d(0), hours: 8 }], d(0), d(6));
    r.day = Math.abs(o.by.u1.pc[50] - 3) < 1e-9 && Math.abs(o.by.u1.pc[100] - 1) < 1e-9 && otSum(o.by.u2) === 0;
    o = otCalc([{ user_id: 'u1', work_date: d(5), hours: 5 }], d(0), d(6)); r.sat = Math.abs(o.by.u1.pc[50] - 3) < 1e-9 && Math.abs(o.by.u1.pc[100] - 2) < 1e-9;
    S.company.overtime_rules = Object.assign({}, R0, { weekend: '100' }); o = otCalc([{ user_id: 'u1', work_date: d(5), hours: 5 }], d(0), d(6)); r.sat100 = o.by.u1.pc[100] === 5 && !o.by.u1.pc[50];
    S.company.overtime_rules = Object.assign({}, R0, { weekend: 'none' }); r.satNone = otSum(otCalc([{ user_id: 'u1', work_date: d(5), hours: 5 }], d(0), d(6)).by.u1) === 0;
    S.company.overtime_rules = Object.assign({}, R0, { tiers: [{ h: 2, pct: 50 }, { h: 2, pct: 75 }, { h: null, pct: 100 }] }); o = otCalc([{ user_id: 'u1', work_date: d(0), hours: 14 }], d(0), d(6)); r.three = o.by.u1.pc[50] === 2 && o.by.u1.pc[75] === 2 && o.by.u1.pc[100] === 2;
    r.txt = otTxt(o) === 'Overarbejde: 50 % 2,0 t · 75 % 2,0 t · 100 % 2,0 t' || otTxt(o);
    S.company.overtime_rules = { on: true, basis: 'week', week_norm: 37, tiers: [{ h: 3, pct: 50 }, { h: null, pct: 100 }], weekend: 'tiers' };
    const rows = [0, 1, 2, 3, 4].map(i => ({ user_id: 'u1', work_date: d(i), hours: 9 }));
    o = otCalc(rows, d(0), d(6)); r.week = Math.abs(o.by.u1.pc[50] - 3) < 1e-9 && Math.abs(o.by.u1.pc[100] - 5) < 1e-9;
    o = otCalc([{ user_id: 'u1', work_date: d(3), hours: 10 }, { user_id: 'u1', work_date: d(4), hours: 10 }], d(3), d(6)); r.partial = Math.abs(o.by.u1.pc[100] - 2.2) < 1e-9;
    // UI: knap + modal + gem
    S.company.overtime_rules = null; renderAll(); r.btn = !document.getElementById('ot-btn-pc').classList.contains('hidden') && !document.getElementById('ot-btn-m').classList.contains('hidden');
    otOpen(); r.modal = !document.getElementById('modal-ot').classList.contains('hidden') && /Normal tid = 8,0 timer/.test(document.getElementById('ot-body').innerText);
    document.querySelector('#ot-body [data-ot=on]').checked = true; document.querySelector('[data-act=ot-tier-add]').click(); r.tiers3 = document.querySelectorAll('#ot-body [data-tier]').length === 3;
    document.querySelector('[data-act=ot-tier-del][data-i="1"]').click(); r.tiers2 = document.querySelectorAll('#ot-body [data-tier]').length === 2;
    await saveOvertime(document.querySelector('[data-act=ot-save]')); const sv = window.__db.companies[0].overtime_rules || S.company.overtime_rules;
    r.saved = sv && sv.on === true && sv.basis === 'day' && sv.tiers.length === 2 && sv.tiers[1].h === null && document.getElementById('modal-ot').classList.contains('hidden');
    S.profile.role = 'svend'; renderAll(); r.svendBtn = document.getElementById('ot-btn-pc').classList.contains('hidden'); otOpen(); r.svendNoModal = document.getElementById('modal-ot').classList.contains('hidden');
    return r; });
  console.log(JSON.stringify(out, null, 1)); console.log('fejl', errs.join('|')||'ingen'); await b.close(); })();
