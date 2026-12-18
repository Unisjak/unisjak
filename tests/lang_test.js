// Tysk/svensk/norsk: ordbogen indlæses, og skærmtekster byttes (også chaufførens Min dag)
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(1500);
  const o = await p.evaluate(async () => {
    const r = {}, box = document.createElement('div'); document.body.appendChild(box);
    for (const [lang, a, bb] of [['de', 'Wiegeschein scannen', 'Stunden erfassen'], ['sv', 'Skanna vågsedel', 'Registrera tid'], ['nb', 'Skann veieseddel', 'Registrer timer']]) {
      S.profile = Object.assign({}, S.profile || {}, { lang }); box.innerHTML = '<button>Scan vejeseddel</button><span>Registrér Timer</span><b>Mandag</b>';
      await uiSync(); await new Promise(x => setTimeout(x, 300));
      r[lang] = box.textContent.includes(a) && box.textContent.includes(bb) && UG_LANGS[lang] && tr('plan', lang) !== I18N.da.plan;
      r[lang + 'Dbg'] = box.textContent;
    }
    S.profile.lang = 'da'; await uiSync(); await new Promise(x => setTimeout(x, 300)); r.back = box.textContent.includes('Scan vejeseddel');
    return r;
  });
  const bad = Object.entries(o).filter(([k, v]) => !/Dbg/.test(k) && v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
