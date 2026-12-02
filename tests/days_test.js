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
    const d = n => fmtDate(new Date(2026, 10, 23 + n));
    const base = { on: true, basis: 'day', start: '06:30', end: '16:00', pause: 0.5, tiers: [{ h: 3, pct: 50 }, { h: null, pct: 100 }], weekend: 'tiers', days: [0, 1, 2, 3] };
    S.company.overtime_rules = base; r.norm = otRules().dayNorm === 9 && otRules().days.length === 4;
    let o = otCalc([0, 1, 2, 3].map(i => ({ user_id: 'u1', work_date: d(i), hours: 9 })).concat([{ user_id: 'u1', work_date: d(4), hours: 5 }]), d(0), d(6));
    r.fri = Math.abs(o.by.u1.pc[50] - 3) < 1e-9 && Math.abs(o.by.u1.pc[100] - 2) < 1e-9;
    S.company.overtime_rules = Object.assign({}, base, { weekend: '100' }); o = otCalc([{ user_id: 'u1', work_date: d(4), hours: 5 }], d(0), d(6)); r.fri100 = o.by.u1.pc[100] === 5;
    S.company.overtime_rules = Object.assign({}, base, { basis: 'week', week_norm: 36 });
    o = otCalc([0, 1, 2, 3].map(i => ({ user_id: 'u1', work_date: d(i), hours: 10 })), d(0), d(6)); r.week4 = Math.abs(o.by.u1.pc[50] - 3) < 1e-9 && Math.abs(o.by.u1.pc[100] - 1) < 1e-9;
    o = otCalc([{ user_id: 'u1', work_date: d(2), hours: 10 }, { user_id: 'u1', work_date: d(3), hours: 10 }], d(2), d(6)); r.part4 = Math.abs(otSum(o.by.u1) - 2) < 1e-9;   // norm 36*2/4=18
    S.company.overtime_rules = null; r.defDays = true; S.company.overtime_rules = { on: true, tiers: base.tiers }; r.defFive = otRules().days.length === 5;
    // UI
    S.company.overtime_rules = base; otOpen(); r.chips = document.querySelectorAll('#ot-body [data-act=ot-day]').length === 7 && /4 arbejdsdage/.test(document.getElementById('ot-body').innerText) && /36,0 timer pr. uge/.test(document.getElementById('ot-body').innerText);
    document.querySelector('[data-act=ot-day][data-i="4"]').click(); r.add = S.otDraft.days.length === 5;
    document.querySelector('[data-act=ot-day][data-i="0"]').click(); r.rem = S.otDraft.days.join() === '1,2,3,4';
    for (const i of [1, 2, 3, 4]) document.querySelector('[data-act=ot-day][data-i="' + i + '"]').click(); r.min1 = S.otDraft.days.length === 1;
    document.querySelector('[data-act=ot-day][data-i="0"]').click(); await saveOvertime(document.querySelector('[data-act=ot-save]'));
    const sv = S.company.overtime_rules; r.saved = sv && sv.days.join() === '0,4' || JSON.stringify(sv.days);
    return r; });
  console.log(JSON.stringify(out)); console.log('fejl', errs.join('|')||'ingen'); await b.close(); })();
