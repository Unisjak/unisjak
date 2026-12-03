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
    S.profile.role = 'svend'; document.body.classList.add('force-mobile'); renderAll();
    const roots = ['tab-home','tab-timer','tab-tasks','tab-ks','tab-conv','tab-materials','tab-cal','modal-timer','modal-edit-ks','modal-newtask','modal-task','modal-photo-note','modal-case','modal-clock','modal-quick','modal-compact'];
    const nav = document.querySelector('nav'); const set = new Set();
    const grab = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t && /[A-Za-zÆØÅæøå]/.test(t) && n.parentNode && !/SCRIPT|STYLE/.test(n.parentNode.tagName)) set.add(t); }
      el.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => ['placeholder','aria-label','title'].forEach(a => { const v = e.getAttribute(a); if (v && /[A-Za-zÆØÅæøå]/.test(v)) set.add('@' + v.trim()); })); };
    roots.forEach(id => { const e = document.getElementById(id); if (e) grab(e); });
    if (nav) grab(nav);
    S.profile.lang = 'uk'; renderAll(); await new Promise(x => setTimeout(x, 500));
    return [...set].filter(x => { const k = x.replace(/^@/, ''); return uiT(k) === k; }); });
  require('fs').writeFileSync('/tmp/claude-0/-home-claude/b9527de1-4d21-53cf-a7bd-e6e7456d8ad6/scratchpad/missing.json', JSON.stringify(out, null, 1));
  console.log(out.length, 'fejl', errs.join('|') || 'ingen'); await b.close(); })();
