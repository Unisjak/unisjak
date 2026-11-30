const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: 'window.supabase={createClient(){return {auth:{onAuthStateChange(){return{data:{subscription:{}}}},getSession:async()=>({data:{session:null}})},from(){return{}},channel(){return{on(){return this},subscribe(){}}},removeChannel(){}}}}' }); if (u.endsWith('.js')) return r.fulfill({ contentType: 'application/javascript', body: '' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///mnt/user-data/outputs/index.html'); await p.waitForTimeout(800);
  const out = await p.evaluate(async () => {
    const db = { tables: { LAYER: { entries: [{ name: 'VAND', colorIndex: 5 }, { name: 'SKJULT', colorIndex: 1, off: true }] }, BLOCK_RECORD: { entries: [{ name: 'BRØND', entities: [{ type: 'CIRCLE', layer: 'VAND', colorIndex: 256, center: { x: 0, y: 0 }, radius: 2 }, { type: 'LINE', layer: 'VAND', colorIndex: 256, startPoint: { x: -2, y: 0 }, endPoint: { x: 2, y: 0 } }] }] } },
      entities: [
        { type: 'LINE', layer: 'VAND', colorIndex: 256, startPoint: { x: 0, y: 0 }, endPoint: { x: 500, y: 100 } },
        { type: 'LWPOLYLINE', layer: 'VAND', colorIndex: 1, flag: 0, vertices: [{ x: 0, y: 50, bulge: 0.5 }, { x: 100, y: 50, bulge: 0 }, { x: 150, y: 120 }] },
        { type: 'ARC', layer: 'VAND', colorIndex: 3, center: { x: 300, y: 50 }, radius: 40, startAngle: 0, endAngle: 3.14159 },
        { type: 'INSERT', name: 'BRØND', layer: 'VAND', colorIndex: 256, insertionPoint: { x: 250, y: 60 }, xScale: 3, yScale: 3, rotation: 0.3 },
        { type: 'TEXT', layer: 'VAND', colorIndex: 7, startPoint: { x: 100, y: 10 }, text: 'Brønd B1 kote 12,3', textHeight: 8, rotation: 0 },
        { type: 'LINE', layer: 'SKJULT', colorIndex: 256, startPoint: { x: 0, y: 0 }, endPoint: { x: 400, y: 400 } },
        { type: 'LINE', layer: 'VAND', colorIndex: 256, startPoint: { x: 9e6, y: 9e6 }, endPoint: { x: 9e6 + 1, y: 9e6 } }
      ] };
    MP.dwg = { m: { Dwg_File_Type: { DWG: 0 } }, L: { dwg_read_data() { return {}; }, convert() { return db; }, dwg_free() { } } };
    const vec = await mapDwgPrepare(new File([new Uint8Array(10)], 'Test.dwg'), () => { });
    const pc = vec.preview(), g0 = pc.getContext('2d'); const d0 = g0.getImageData(0, 0, pc.width, pc.height).data; let non = 0; for (let i = 0; i < d0.length; i += 4) if (d0[i] < 200 || d0[i + 1] < 200 || d0[i + 2] < 200) non++;
    // top-level bånd: tæl indhold i alle rækker
    let bandNon = 0, rows = Math.ceil(vec.H / 512); for (let ty = 0; ty < rows; ty++) { const th = Math.min(512, vec.H - ty * 512), b = await vec.band(5, 1, vec.W, ty, th); const dd = b.getContext('2d').getImageData(0, 0, Math.min(b.width, 4000), th).data; for (let i = 0; i < dd.length; i += 4) if (dd[i] < 200 || dd[i + 1] < 200 || dd[i + 2] < 200) bandNon++; }
    return { diag: window.__dwgDiag, name: 'Test.png', w: vec.W, h: vec.H, count: vec.count, non: Math.min(non, bandNon), pw: pc.width, bandNon, url: pc.toDataURL('image/png').slice(22) };
  });
  require('fs').writeFileSync('/var/tmp/dwg_test.png', Buffer.from(out.url, 'base64')); delete out.url; console.log(out.diag); delete out.diag; console.log(JSON.stringify(out), errs);
  const ok = out.name === 'Test.png' && out.non > 500 && out.count >= 6 && out.w <= 30000 && out.bandNon > 500 && !errs.length; console.log(ok ? 'ALT OK' : 'FEJL'); await b.close();
})();
