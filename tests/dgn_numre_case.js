(async () => {
  const buf = await (await fetch('http://x.test/__dgn')).arrayBuffer();
  S.profile = S.profile || {}; S.profile.role = 'admin'; S.currentProject = 'p1'; UT.on = true;
  const el = document.createElement('div'); el.id = 'ut-ov'; document.body.appendChild(el);
  const st = await mapDwgPrepare(new File([buf], 'x.dgn'), null);
  utEdit({ id: 't1', name: 'f5', version: 1, crs: st.crs, doc: utNewDoc(), under: { prims: utCompact(st.prims), bb: st.bb } });
  await new Promise(r => setTimeout(r, 300)); utAuto(true);
  const W = UT.doc.ents.filter(e => e.t === 'w'), c = {}; W.forEach(w => { if (w.no) c[w.no] = (c[w.no] || 0) + 1; });
  const w = W.find(x => x.no === '87200'), v = W.find(x => x.no === '87230');
  return { wells: W.length, noNum: W.filter(x => !x.no).length, dup: Object.values(c).filter(n => n > 1).length, w87200: w && [w.kt, w.bk], v87230: v && [v.kt, v.bk, v.vb], kt: W.filter(x => x.kt != null).length, pipes: UT.doc.ents.filter(e => e.t === 'r').length };
})()
