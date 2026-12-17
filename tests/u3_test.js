// UniTegn 3D: rør, brønde, jordlag som flader og skrællet lag (kræver three r170 i /tmp/three/build – hent med sparse git clone)
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync('/home/claude/unisjak/tests/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const THREE = fs.readFileSync('/tmp/three/build/three.module.min.js', 'utf8');
// enkel Delaunay (Bowyer-Watson) kun til testen – appen bruger Delaunator
const DEL = `window.Delaunator=function(co){const n=co.length/2,P=[];for(let i=0;i<n;i++)P.push([co[2*i],co[2*i+1]]);let mx=Math.min(...P.map(p=>p[0])),my=Math.min(...P.map(p=>p[1])),Mx=Math.max(...P.map(p=>p[0])),My=Math.max(...P.map(p=>p[1])),d=Math.max(Mx-mx,My-my)*20;P.push([mx-d,my-d],[mx+3*d,my-d],[mx-d,my+3*d]);let T=[[n,n+1,n+2]];const cc=t=>{const[a,b,c]=t.map(i=>P[i]),D=2*(a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1])),ux=((a[0]**2+a[1]**2)*(b[1]-c[1])+(b[0]**2+b[1]**2)*(c[1]-a[1])+(c[0]**2+c[1]**2)*(a[1]-b[1]))/D,uy=((a[0]**2+a[1]**2)*(c[0]-b[0])+(b[0]**2+b[1]**2)*(a[0]-c[0])+(c[0]**2+c[1]**2)*(b[0]-a[0]))/D;return[ux,uy,(a[0]-ux)**2+(a[1]-uy)**2]};for(let i=0;i<n;i++){const p=P[i],bad=T.filter(t=>{const c=cc(t);return(p[0]-c[0])**2+(p[1]-c[1])**2<c[2]});const E=[];bad.forEach(t=>[[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]].forEach(e=>{const k=E.findIndex(f=>f[0]===e[1]&&f[1]===e[0]);if(k>=0)E.splice(k,1);else E.push(e)}));T=T.filter(t=>!bad.includes(t));E.forEach(e=>T.push([e[0],e[1],i]))}this.triangles=T.filter(t=>t.every(i=>i<n)).flat()};`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1300, height: 800 } }); const errs = []; p.on('pageerror', e => { if (!/cb is not/.test(e.message)) errs.push(e.message); }); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.route('**/*', r => { const u = r.request().url(); if (u.includes('three.module')) return r.fulfill({ contentType: 'application/javascript', body: THREE }); if (u.includes('delaunator')) return r.fulfill({ contentType: 'application/javascript', body: DEL }); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(1500);
  const out = await p.evaluate(async () => {
    S.profile = S.profile || {}; S.profile.role = 'admin'; S.currentProject = 'p1'; UT.on = true;
    const el = document.createElement('div'); el.id = 'ut-ov'; document.body.appendChild(el);
    utEdit({ id: 't1', name: 'E45 test', version: 1, crs: 'EPSG:4094', doc: utNewDoc(), under: null });
    const x0 = 365000, y0 = 1155000, W = [];
    for (let i = 0; i < 5; i++) W.push(utAddEnt({ t: 'w', x: x0 + i * 40, y: y0 + i * 6, no: '8650' + i, dia: 1000, kt: 50.2 + i * 0.05, bk: 46.5 - i * 0.2, ly: 'Brønde' }));
    for (let i = 0; i < 4; i++) utAddEnt({ t: 'r', a: W[i].id, b: W[i + 1].id, via: [], dn: 400, mat: 'Beton', sys: 'RV', ly: 'Rør' });
    utAddEnt({ t: 'r', a: W[1].id, b: null, pa: null, pb: [x0 + 40, y0 + 40], via: [], dn: 200, mat: 'PP', ly: 'Rør' });
    const rows = []; const lay = [['Asfalt', 50.3, 0], ['Stabilgrus', 50.0, 0], ['Bundsand', 49.6, 0], ['Råjord', 49.2, 0.3]];
    lay.forEach(([n, z, w]) => { for (let i = 0; i <= 16; i++) for (let j = -2; j <= 2; j++) { const x = x0 - 5 + i * 13, y = y0 + j * 4 + i * 2; rows.push([n.toLowerCase() + '.' + i + j, x, y, z - (i * 0.05) + Math.sin(i + j) * w, '', n]); } });
    UTM.pid = 'p1'; UTM.loaded = true; UTM.files = [{ id: 'f1', name: 'lag.csv', n: rows.length, crs: 'EPSG:4094', path: 'x', created_at: '' }]; UTM.raw = { f1: { crs: 'EPSG:4094', rows } }; utmBuild();
    u3Open(); $('u3-wrap').style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:650px'; $('u3-cv').style.cssText = 'width:1000px;height:650px'; await new Promise(r => setTimeout(r, 2500));
    const n = U3.grp ? U3.grp.children.length : -1, surf = U3.grp ? U3.grp.children.filter(o => o.userData.k === 's').length : -1;
    U3.ex = 3; u3Fill(); U3.dirty = true; await new Promise(r => setTimeout(r, 300));
    u3Cam(); U3.r.render(U3.scene, U3.cam); const gq = U3.r.getContext(), px = new Uint8Array(4); gq.readPixels(50, 50, 1, 1, gq.RGBA, gq.UNSIGNED_BYTE, px); const dbg = { px: [...px].join(','), lost: gq.isContextLost(), bg: U3.scene.background && U3.scene.background.getHexString(), gl: !!U3.r.getContext(), w: $('u3-cv').width, h: $('u3-cv').height, cam: U3.cam.position.toArray().map(Math.round), tg: U3.tg && U3.tg.toArray().map(Math.round), rad: Math.round(U3.rad), raf: U3.raf }; const img1 = $('u3-cv').toDataURL();
    U3.peel = 2; u3Fill(); u3Side(); U3.th = 0.4; U3.ph = 0.35; U3.rad *= 0.6; U3.dirty = true; await new Promise(r => setTimeout(r, 300));
    const surf2 = U3.grp.children.filter(o => o.userData.k === 's').map(o => o.userData.t);
    const img2 = $('u3-cv').toDataURL(); const side = $('u3-side').innerText.slice(0, 200);
    u3Close(); return { dbg, n, surf, surf2, miss: U3.d.miss, side, img1, img2, closed: !$('u3-ov') };
  });
  ['img1', 'img2'].forEach(k => { fs.writeFileSync('/tmp/utm/' + k + '.png', Buffer.from(out[k].split(',')[1], 'base64')); delete out[k]; });
  console.log(JSON.stringify(out), errs); await b.close();
})();
