(async () => {
  const buf = await (await fetch('http://x.test/__dgn')).arrayBuffer();
  S.profile = S.profile || {}; S.profile.role = 'admin'; S.currentProject = 'p1'; UT.on = true;
  const el = document.createElement('div'); el.id = 'ut-ov'; document.body.appendChild(el);
  const st = await mapDwgPrepare(new File([buf], 'x.dgn'), null);
  utEdit({ id: 't1', name: 'f5', version: 1, crs: st.crs, doc: utNewDoc(), under: { prims: utCompact(st.prims), bb: st.bb } });
  await new Promise(r => setTimeout(r, 300)); utAuto(true);
  const W = UT.doc.ents.filter(e => e.t === 'w'), R = UT.doc.ents.filter(e => e.t === 'r');
  const g = no => { const w = W.find(x => x.no === no); return w && { kt: w.kt, bk: w.bk, z3: w.z3, vb: !!w.vb, pipes: R.filter(r => r.a === w.id || r.b === w.id).map(r => [r.dn, (UT.wm[r.a] || {}).no, (UT.wm[r.b] || {}).no, r.ia, r.ib, r.z3 ? '3D' : 'tekst/z', utFall(r) && +utFall(r).toFixed(1)]) }; };
  return { wells: W.length, w3: W.filter(w => w.z3).length, pipes: R.length, r3: R.filter(r => r.z3).length, noH: R.filter(r => typeof r.ia !== 'number').length, neg: R.filter(r => { const f = utFall(r); return f != null && f < 0; }).length, w87200: g('87200'), v87230: g('87230'), msg: document.body.innerText.match(/Højder læst[^\n]*/)?.[0] };
})()
