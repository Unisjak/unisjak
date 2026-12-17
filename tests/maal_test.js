// UniTegn – indmålinger: tolkning af Trimble-fil, lag, visning og panel (kører mod falsk Supabase)
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSV = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : 'bt1000.001,1156237.730,366256.473,46.239,\ngravekasse001,1155718.164,365251.348,47.305,\nbr1000bt.001,1156050.542,365824.671,52.091,\n20ral.001,1156509.349,368254.945,54.230,\nLinePt1,1156235.977,366284.361,46.248,Line2\nLinePt2,1156235.653,366309.289,47.233,Line2\n';
(async () => {
    const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = []; p.on('pageerror', e => { if (!/cb is not a function/.test(e.message)) errs.push(e.message); });   // falsk channel().subscribe() kræver cb (gælder også utLive)
    await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
    await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(1500);
    const r = await p.evaluate(csv => {
        S.profile = S.profile || { role: 'admin', company_id: 'c1' }; S.profile.role = 'admin'; S.currentProject = 'p1';
        UT.on = true; let el = document.createElement('div'); el.id = 'ut-ov'; el.className = 'fixed inset-0 flex flex-col'; el.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column'; document.body.appendChild(el);
        utEdit({ id: 't1', name: 'Test', version: 1, crs: 'EPSG:4094', doc: utNewDoc(), under: null });
        const o = utmOrient(utmParse(csv)); UTM.pid = 'p1'; UTM.loaded = true; UTM.files = [{ id: 'f1', name: 'AFV.csv', n: o.rows.length, crs: o.crs, path: 'x', created_at: new Date().toISOString() }]; UTM.raw = { f1: { crs: o.crs, rows: o.rows } }; utmBuild();
        UT.panel = 'maal'; UT.side = true; utPanelRefresh(); utSize(); utmFit(); utPaint();
        const pt = UTM.pts.find(q => q.ly === 'Brønde'); UT.v = { x: pt.x, y: pt.y, s: 20 }; const hit = utmHit(pt.x + 0.1, pt.y);
        const html = $('ut-panel').innerHTML;
        utmAct('ut-m-ly', { n: 'Brønde' }); const hid = utmHidden('Brønde') && !utmHit(pt.x, pt.y); utmAct('ut-m-ly', { n: 'Brønde' });
        UTM.pick = hit; utmFit(); utPanelRefresh(); utPaint();
        return { crs: o.crs, n: UTM.pts.length, lines: UTM.lines.length, hit: hit && hit.n, unk: /mangler et lag/.test(html), tab: /Målinger/.test(html) || /Målinger/.test($('ut-panel').innerHTML), hid, layers: utmCounts() };
    }, CSV);
    await p.screenshot({ path: '/tmp/utm/shot.png' });
    console.log(JSON.stringify(r), errs); await b.close();
    if (errs.length || !r.hit || !r.unk || !r.hid || r.crs !== 'EPSG:4094') process.exit(1);
})();
