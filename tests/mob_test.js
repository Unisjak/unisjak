const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE });
    if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await page.goto('file:///home/claude/unisjak/index.html'); await page.addStyleTag({ content: CSS }); await page.waitForTimeout(200);
  await page.evaluate(() => lpGo('login')); await page.fill('#login-email', 'm@t.dk'); await page.fill('#login-password', 'testtest1'); await page.click('#btn-login'); await page.waitForTimeout(800);
  const out = await page.evaluate(async () => {
    const r = {}; const vis = id => !document.getElementById(id).classList.contains('hidden');
    S.company.overtime_rules = { on: true, basis: 'day', start: '07:00', end: '16:00', pause: 1, tiers: [{ h: 3, pct: 50 }, { h: null, pct: 100 }], weekend: 'tiers' };
    const { wk } = weekRange(); S.profiles.push({ id: 'u9', full_name: 'Anna', active: true, role: 'svend' });
    S.time = [{ id: 'a', user_id: S.profile.id, work_date: wk, hours: 11.5, start_time: '06:00', end_time: '18:00' }];
    switchTab('timer'); renderTimerTab(); renderPayroll();
    const t = document.getElementById('tab-timer').innerText;
    r.week = document.getElementById('week-total-hours').textContent === '11,5' && /af 40,0 timer/.test(document.getElementById('week-bar-txt').textContent) && parseFloat(document.getElementById('week-bar').style.width) > 20;
    r.ot = !document.getElementById('stat-ot-row').classList.contains('hidden') && /50 % 3,0 t/.test(document.getElementById('stat-ot').innerText);
    r.btnOrder = t.indexOf('Registrér timer') < t.indexOf('Lønperiode') && t.indexOf('Registrér timer') >= 0;
    r.payroll = /Timer i alt/i.test(document.getElementById('m-payroll').innerText);
    r.adminGear = !document.getElementById('ot-btn-m').classList.contains('hidden');
    S.profile.role = 'svend'; renderAll(); switchTab('timer'); renderTimerTab(); r.empNoGear = document.getElementById('ot-btn-m').classList.contains('hidden') && !/Godkendelse af uge/.test(Array.from(document.querySelectorAll('#tab-timer .mgr-only')).filter(e => getComputedStyle(e).display !== 'none').map(e => e.innerText).join(''));
    S.company.overtime_rules = null; renderTimerTab(); r.off = document.getElementById('stat-ot-row').classList.contains('hidden') && /af 37,0 timer/.test(document.getElementById('week-bar-txt').textContent);
    return r; });
  console.log(JSON.stringify(out)); console.log('fejl', errs.join('|')||'ingen'); await b.close(); })();
