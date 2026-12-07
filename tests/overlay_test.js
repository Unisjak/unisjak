const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: 'window.supabase={createClient(){return {auth:{onAuthStateChange(){return{data:{subscription:{}}}},getSession:async()=>({data:{session:null}})},from(){return{}},channel(){return{on(){return this},subscribe(){}}},removeChannel(){}}}}' }); if (u.endsWith('.js')) return r.fulfill({ contentType: 'application/javascript', body: '' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(800);
  const o = await p.evaluate(async () => {
    const mk = (k, H, ox, oy, pts) => ({ k, H, ox, oy, crs: null, L: ['a'], C: ['#000'], T: ['LINE'], B: [], I: [[0, 0, 0, 0, 0, 0, -1, pts]] });
    // A: k=2 px/m, H=200 -> linje fra E=1000..1050 ved N=2050 (y=100)
    const A = vecParse(mk(2, 200, 1000, 2000, [0, 5000, 5000, 5000]));
    // B: k=4, H=400, origo (1010,2010); linje E=1010..1030 ved N=2040 => lokal x 0..20m, y fra bund 30m
    const B = vecParse(mk(4, 400, 1010, 2010, [0, 3000, 2000, 3000]));
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:200px'; document.body.appendChild(host);
    const cv = document.createElement('canvas'); host.appendChild(cv);
    const map = { getSize: () => ({ x: 200, y: 200 }), getZoom: () => 0, containerPointToLatLng: a => ({ lng: a[0], lat: -a[1] }), getMaxZoom: () => 3 };
    MP.vec = Object.assign(A, { map, cv, W: 200, tl: null, hidden: new Set(), sel: null, raf: 0, sched() { vecDraw(); },
      ov: [{ id: 'x', on: true, a: 1, col: '#ff0000', F: B }] });
    vecDraw();
    const g = cv.getContext('2d'), px = (x, y) => Array.from(g.getImageData(x, y, 1, 1).data);
    // forventet i A-pixel: E=1010..1030 -> x=20..60 ; N=2040 -> y = 200 - 80 = 120
    return { onLine: px(40, 120), off: px(40, 150), aLine: px(10, 100) };
  });
  console.log(JSON.stringify(o), errs); await b.close();
})();
