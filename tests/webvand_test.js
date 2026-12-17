// UniTegn: eksisterende brønde fra DWG (Webvand-udtræk, mock af mapDwgPrepare) + eksport til Excel/DANDAS-XML
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync('/home/claude/unisjak/tests/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const MOCK = fs.readFileSync('' + (process.argv[2] || '/tmp/wv/mock.json') + '', 'utf8');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage(); const errs=[]; p.on('pageerror', e => { if (!/cb is not/.test(e.message)) errs.push(e.message); });
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(1500);
  const out = await p.evaluate(async mock => {
    const M = JSON.parse(mock); mapDwgPrepare = async () => M;
    const o = await utmFromCad({ name: 'x.dwg' });
    const c = {}; o.rows.forEach(r => { c[r[5]] = (c[r[5]] || 0) + 1; });
    const ee = o.rows.find(r => r[0] === '103');
    S.profile = S.profile || {}; S.profile.role = 'admin'; S.currentProject = 'p1'; UT.on = true;
    const el = document.createElement('div'); el.id = 'ut-ov'; document.body.appendChild(el);
    const doc = utNewDoc(); utEdit({ id: 't1', name: 'E45 afvanding', version: 1, crs: 'EPSG:4094', doc, under: null });
    const a = utAddEnt({ t: 'w', x: 365000, y: 1155000, no: '86531', dia: 1000, kt: 48.2, bk: 45.1, ly: 'Brønde' }), bb = utAddEnt({ t: 'w', x: 365040, y: 1155000, no: '86532', dia: 1000, kt: 48.0, bk: 44.9, ly: 'Brønde' });
    utAddEnt({ t: 'r', a: a.id, b: bb.id, via: [], dn: 315, mat: 'PP', sys: 'RV', ly: 'Rør' });
    let saved = []; saveBytesRaw = (bytes, mime, name) => saved.push([name, new TextDecoder().decode(bytes)]);
    utWvCsv(); utWvXml();
    return { crs: o.crs, n: o.rows.length, c, ee, files: saved.map(s => s[0]), csv: saved[0][1].slice(0, 400), xml: saved[1][1].slice(0, 700) };
  }, MOCK);
  console.log(JSON.stringify(out, null, 1), errs); await b.close();
})();
