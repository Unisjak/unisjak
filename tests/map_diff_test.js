const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const line=(pts,li)=>{const a=[];pts.forEach(q=>a.push(q[0]*100,q[1]*100));return [0,li,0,0,0,10,-1,a]};
 const mkJ=I=>({k:1,H:1000,L:['VEJ','KLOAK'],C:['#000'],T:[''],B:[],I,ox:0,oy:0,crs:'EPSG:25832'});
 const oldJ=mkJ([line([[10,10],[50,10]],0),line([[10,20],[50,20]],0),line([[10,30],[50,30]],1),[1,0,0,0,-1,500,500,200,0,'A1']]);
 const newJ=mkJ([line([[50,10],[10,10]],0),line([[10,20],[50,20]],0),line([[10,40],[50,40]],1),line([[0,0],[5,5]],1),[1,0,0,0,-1,500,500,200,0,'A2']]);
 const Fn=vecParse(newJ), V=Object.assign(Fn,{hidden:new Set(),sched(){},map:{fitBounds(b){window.__fb=b}}});
 MP.arch=[{id:'old',tiles:{base:'b/',feat:'f.json'}}]; MP.list=[{id:'new',prev_id:'old',tiles:{base:'c/',feat:'g.json'}}]; MP.cur='new';
 sb.storage={from:()=>({download:async()=>({data:new Blob([JSON.stringify(oldJ)]),error:null})})};
 const pn=document.createElement('div');pn.id='map-lay';document.body.appendChild(pn); MP.vec=V;
 await vecDiffOn(V,MP.arch[0]);
 const r={add:V.diff.add.length,rem:V.diff.rem.length,lay:JSON.stringify(V.diff.lay)};
 vecLayHtml(); r.panel=/Ændringer siden forrige/.test(pn.innerText)&&/nye/.test(pn.innerText);
 vecDiffZoom(V); r.fb=JSON.stringify(window.__fb);
 // arkiv-visning
 r.cur=!!mapCur();
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()