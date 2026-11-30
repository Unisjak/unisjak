const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: 'window.supabase={createClient(){return {auth:{onAuthStateChange(){return{data:{subscription:{}}}},getSession:async()=>({data:{session:null}})},from(){return{}},channel(){return{on(){return this},subscribe(){}}},removeChannel(){}}}}' }); if (u.endsWith('.js')) return r.fulfill({ contentType: 'application/javascript', body: '' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///mnt/user-data/outputs/index.html'); await p.waitForTimeout(800);
  const o = await p.evaluate(async () => {
    const res = {}, O = 366000, P = 1155000;
    const db = { tables: { LAYER: { entries: [{ name: 'TA_G_RGN_LednT', colorIndex: 5 }, { name: 'TA_G_RGN_BronT', colorIndex: 1 }] }, BLOCK_RECORD: { entries: [] } }, entities: [
      { type: 'LINE', layer: 'TA_G_RGN_LednT', colorIndex: 256, startPoint: { x: O, y: P }, endPoint: { x: O + 100, y: P + 30 } },
      { type: 'LINE', layer: 'TA_G_RGN_LednT', colorIndex: 256, startPoint: { x: O + 100, y: P + 30 }, endPoint: { x: O + 220, y: P + 30 } },
      { type: 'CIRCLE', layer: 'TA_G_RGN_BronT', colorIndex: 256, center: { x: O + 100, y: P + 30 }, radius: 0.6 },
      { type: 'TEXT', layer: 'TA_G_RGN_LednT', colorIndex: 256, startPoint: { x: O + 96, y: P + 33 }, text: 'Ø400 beton', textHeight: 2 },
      { type: 'POINT', layer: 'TA_G_RGN_BronT', colorIndex: 256, position: { x: O + 104, y: P + 26 } },
      { type: 'LINE', layer: 'TA_G_RGN_LednT', colorIndex: 256, startPoint: { x: O + 5000, y: P + 3000 }, endPoint: { x: O + 5000, y: P + 3002 } }] };
    MP.dwg = { m: { Dwg_File_Type: { DWG: 0 } }, L: { dwg_read_data() { return {}; }, convert() { return db; }, dwg_free() { } } };
    const v = await mapDwgPrepare(new File([new Uint8Array(4)], 'a.dwg'), () => { });
    const blob = v.features(); res.size = blob.size; const j = JSON.parse(await blob.text()); res.items = j.I.length; res.L = j.L; res.T = j.T;
    const F = vecParse(j); res.parsed = F.items.length;
    // falsk kort der kun oversætter pixel <-> container 1:1 ved zoom 0
    const host = document.createElement('div'); host.id = 'hh'; host.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:600px;background:#ddd;z-index:99999'; document.body.appendChild(host);
    const s = 1, x0 = 0, y0 = 0; let zoom = 0, tlx = 0, tly = 0;
    const map = { getSize: () => ({ x: 900, y: 600 }), getZoom: () => zoom, containerPointToLatLng: a => ({ lng: tlx + a[0] / Math.pow(2, zoom), lat: -(tly + a[1] / Math.pow(2, zoom)) }), on() { } };
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;left:0;top:0'; host.appendChild(cv);
    const box = id => { const d = document.createElement('div'); d.id = id; d.style.cssText = 'position:absolute;display:none'; host.appendChild(d); };
    box('map-feat'); box('map-lay');
    MP.vec = Object.assign(F, { map, cv, W: v.W, tl: { setOpacity(o) { res.op = o; } }, hidden: new Set(), sel: null, raf: 0, sched() { vecDraw(); } });
    zoom = 0; tlx = 0; tly = 0; vecDraw();
    // find pixel position of the circle (brønd) i pixelrum
    const circ = F.items.find(i => i.t === 0 && i.z === 1 && i.r > 0); res.circ = !!circ;
    const cx = (circ.x0 + circ.x1) / 2, cy = (circ.y0 + circ.y1) / 2; res.cxy = [Math.round(cx), Math.round(cy), v.W, v.H];
    // forskyd visningen så brønden er midt i skærmen, zoom så 1 px = 1 enhed*3
    zoom = 2; tlx = cx - 450 / 4; tly = cy - 300 / 4; vecDraw();
    vecPick(450, 300 - 0.6 * F.k * 4 + 2); res.sel = !!MP.vec.sel; res.info = document.getElementById('map-feat').innerText;
    // klik på ledning lidt ved siden af
    const ln = F.items.find(i => i.t === 0 && !i.z); const mx = (ln.px[0] + ln.px[1]) / 2, my = (ln.py[0] + ln.py[1]) / 2;
    tlx = mx - 450 / 4; tly = my - 300 / 4; vecDraw(); vecPick(450, 304); res.line = document.getElementById('map-feat').innerText;
    // skjul lag
    MP.vec.hidden.add(F.L.indexOf('TA_G_RGN_LednT')); vecDraw(); res.hiddenOp = res.op;
    const png = cv.toDataURL('image/png').slice(22); res.png = png; MP.vec.hidden.clear(); vecDraw();
    res.png2 = cv.toDataURL('image/png').slice(22);
    return res;
  });
  require('fs').writeFileSync('/var/tmp/vec1.png', Buffer.from(o.png2, 'base64')); delete o.png; delete o.png2; console.log(JSON.stringify(o, null, 1), errs);
  const ok = o.items === o.parsed && o.sel && /Brønd|BronT/.test(o.info) && /Diameter/.test(o.info) && /Ø400/.test(o.info) && o.items === 5 && /Længde/.test(o.line) && /Regnvand/.test(o.info) && !errs.length; console.log(ok ? 'ALT OK' : 'FEJL'); await b.close();
})();
