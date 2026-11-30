const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await (await b.newContext()).newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: 'window.supabase={createClient(){return {auth:{onAuthStateChange(){return{data:{subscription:{}}}},getSession:async()=>({data:{session:null}})},from(){return{}},channel(){return{on(){return this},subscribe(){}}},removeChannel(){}}}}' }); if (u.endsWith('.js')) return r.fulfill({ contentType: 'application/javascript', body: '' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///mnt/user-data/outputs/index.html'); await p.waitForTimeout(800);
  const o = await p.evaluate(async () => {
    const res = {}, K = { lat: 55.4904, lng: 9.4722 };
    const u32 = GEO.toUtm(K.lat, K.lng, GEO.zoneOf('EPSG:25832')); res.u32 = [Math.round(u32.e), Math.round(u32.n)];
    const d2 = GEO.toUtm(K.lat, K.lng, GEO.zoneOf('EPSG:4094')); res.d2 = [Math.round(d2.e), Math.round(d2.n)];
    const back = GEO.fromUtm(d2.e, d2.n, GEO.zoneOf('EPSG:4094')); res.rt = [back.lat.toFixed(7), back.lng.toFixed(7)];
    res.det = [GEO.detect(367500, 1156000), GEO.detect(u32.e, u32.n), GEO.detect(1, 2)];
    const c10 = GEO.toUtm(56, 10, GEO.zoneOf('EPSG:4094')); res.cm = [Math.round(c10.e), Math.round(c10.n)];
    // DWG i DKTM2 -> automatisk georeference
    const O = 366000, P = 1155000, db = { tables: { LAYER: { entries: [] }, BLOCK_RECORD: { entries: [] } }, entities: [{ type: 'LINE', layer: '0', startPoint: { x: O, y: P }, endPoint: { x: O + 5000, y: P + 3000 } }, { type: 'LINE', layer: '0', startPoint: { x: O, y: P + 3000 }, endPoint: { x: O + 5000, y: P } }] };
    MP.dwg = { m: { Dwg_File_Type: { DWG: 0 } }, L: { dwg_read_data() { return {}; }, convert() { return db; }, dwg_free() { } } };
    const v = await mapDwgPrepare(new File([new Uint8Array(4)], 'a.dwg'), () => { }); res.vec = { crs: v.crs, n: v.ctrl.length, c0: v.ctrl[0], c2: v.ctrl[2], W: v.W, H: v.H };
    const fit = mapFit(v.ctrl); res.fit = !!fit;
    return res;
  });
  console.log(JSON.stringify(o, null, 1), errs);
  const ok = Math.abs(o.d2[0] - 366600) < 1500 && o.d2[1] > 1.14e6 && o.d2[1] < 1.17e6 && o.rt[0] === '55.4904000' && o.det[0] === 'EPSG:4094' && o.det[1] === 'EPSG:25832' && o.det[2] === null && o.cm[0] === 400000 && o.vec.crs === 'EPSG:4094' && o.vec.n === 4 && o.fit && !errs.length;
  console.log(ok ? 'ALT OK' : 'FEJL'); await b.close();
})();
