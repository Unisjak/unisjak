// Kører et testscript mod index.html med en DGN/DWG-fil: node tests/dgn_run.js <fil> <script>
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync('/home/claude/unisjak/tests/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const FILE = process.argv[2], SCRIPT = fs.readFileSync(process.argv[3], 'utf8');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = []; p.on('pageerror', e => { if (!/cb is not/.test(e.message)) errs.push(e.message); });
  const DGN = fs.readFileSync(FILE);
  await p.route('**/*', r => { const u = r.request().url(); if (u.includes('/__dgn')) return r.fulfill({ contentType: 'application/octet-stream', body: DGN }); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(1500);
  const out = await p.evaluate(SCRIPT);
  if (out && out.img) { fs.writeFileSync('/tmp/dgn/shot.png', Buffer.from(out.img.split(',')[1], 'base64')); delete out.img; }
  console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 1)); if (errs.length) console.log('ERR', errs.slice(0, 5)); await b.close();
})();
