(async () => {
  const buf = await (await fetch('http://x.test/__dgn')).arrayBuffer();
  S.profile = S.profile || {}; S.profile.role = 'admin'; S.currentProject = 'p1'; UT.on = true;
  const el = document.createElement('div'); el.id = 'ut-ov'; document.body.appendChild(el);
  const vec = await mapDwgPrepare(new File([buf], 'x.dgn'), null);
  utEdit({ id: 't1', name: 'f5', version: 1, crs: vec.crs, doc: utNewDoc(), under: { prims: utCompact(vec.prims), bb: vec.bb } });
  await new Promise(r => setTimeout(r, 300)); utAuto(true);
  let fj = vec.features(); if (fj instanceof Blob) fj = await fj.text(); else if (typeof fj !== 'string') fj = new TextDecoder().decode(fj);
  const F = vecParse(JSON.parse(fj));
  const cv = document.createElement('canvas'); document.body.appendChild(cv);
  const t = F.items.find(o => o.t === 1 && o.tx === '87200');
  const W = 1100, H = 700; let z = 1.5;
  const map = { getSize: () => ({ x: W, y: H }), getZoom: () => z, containerPointToLatLng: () => { const s = Math.pow(2, z); return { lng: t.x - W / 2 / s, lat: -(t.y - H / 2 / s) }; } };
  const V = MP.vec = Object.assign(F, { map, cv, W: vec.W, tl: null, pc: true, hidden: new Set(), sel: null, raf: 0, last: null, sched: () => {} });
  KUT.rows = [{ name: 'f5', crs: vec.crs, doc: JSON.parse(JSON.stringify(UT.doc)) }]; kutBuild(V);
  const out = { nw: V.ut.w.length, nr: V.ut.r.length };
  for (const zz of [0, 1.5, 3]) { z = zz; vecDraw(); out['z' + zz] = cv.toDataURL(); }
  z = 1.5; const s = Math.pow(2, z); out.pick = (kutPick(V, t.x + 1.9 * V.k, t.y - 1.75 * V.k, s) || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 200);
  return out;
})()
