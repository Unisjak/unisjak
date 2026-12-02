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
    switchPcView('timers'); r.noLink = !/Indstillinger: lønperiode/.test(document.getElementById('pc-payroll').innerText);
    otOpen(); const t = document.getElementById('ot-body').innerText; r.inModal = /ønperioden slutter den/i.test(t) && /data-act="al-cfg"/.test(document.getElementById('ot-body').innerHTML);
    document.querySelector('#ot-body [data-ot=payday]').value = '25'; await saveOvertime(document.querySelector('[data-act=ot-save]')); r.payday = payCutoff() === 25 && document.getElementById('modal-ot').classList.contains('hidden');
    return r; });
  console.log(JSON.stringify(out)); console.log('fejl', errs.join('|')||'ingen'); await b.close(); })();
