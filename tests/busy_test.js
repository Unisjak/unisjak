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
  const pre = await page.evaluate(async () => {
    const r = {}; r.wrapped = ['handleAct', 'labUpload', 'saveTimerEntry', 'cpMatsSave', 'doLogin'].map(n => !!window[n].__busy);
    S.company.modules = Object.assign({}, S.company.modules, { compact: true }); S.company.compaction_materials = [{ name: 'Stabilgrus', min: 97 }];
    sb.rpc = async (fn, a) => { await new Promise(x => setTimeout(x, 700)); return { data: a.p_list, error: null }; };
    cpMatsOpen(); return r; });
  const btn = page.locator('#modal-cp-mats button[onclick*="cpMatsSave"]');
  await btn.click({ force: true }); await page.waitForTimeout(300);
  const during = await btn.evaluate(e => ({ busy: e.classList.contains('btn-busy'), spin: !!e.querySelector('.busy-i') }));
  await page.waitForTimeout(1200);
  const after = await btn.evaluate(e => ({ busy: e.classList.contains('btn-busy'), spin: !!e.querySelector('.busy-i') })).catch(() => 'gone');
  console.log(JSON.stringify({ pre, during, after })); console.log('fejl', errs.join('|')||'ingen'); await b.close(); })();
