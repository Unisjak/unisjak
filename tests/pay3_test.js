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
    S.company.overtime_rules = { on: true, basis: 'day', start: '07:00', end: '16:00', pause: 1, tiers: [{ h: 3, pct: 50 }, { h: null, pct: 100 }], weekend: 'tiers' };
    const today = new Date(); const ds = fmtDate(addDays(today, -1)); const dow = (addDays(today, -1).getDay() + 6) % 7;
    S.profiles.push({ id: 'u9', full_name: 'Anna', active: true, role: 'svend' });
    S.time = [{ id: 'a', user_id: S.profile.id, work_date: ds, hours: 11.5 }, { id: 'b', user_id: 'u9', work_date: ds, hours: 8 }];
    switchPcView('timers'); renderPayroll(); const t = document.getElementById('pc-payroll').innerText;
    r.tiles = /Timer i alt/i.test(t) && /Normal tid/i.test(t) && /Overarbejde 50 %/i.test(t) && /Overarbejde 100 %/i.test(t);
    r.table = document.querySelectorAll('#pc-payroll tbody tr').length === 3;
    r.vals = dow > 4 ? 'weekend' : /3,0/.test(document.querySelector('#pc-payroll tbody tr').innerText);
    S.company.overtime_rules = null; renderPayroll(); r.off = !/Normal tid/i.test(document.getElementById('pc-payroll').innerText) && /Timer i alt/i.test(document.getElementById('pc-payroll').innerText);
    S.time = []; renderPayroll(); r.empty = /Ingen timer/.test(document.getElementById('pc-payroll').innerText);
    return r; });
  console.log(JSON.stringify(out)); console.log('fejl', errs.join('|')||'ingen'); await b.close(); })();
