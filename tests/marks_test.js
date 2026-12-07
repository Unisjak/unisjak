const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',active:true};
 window.L={polyline:()=>({on(){},addTo(){return this}}),circle:()=>({on(){},addTo(){return this}}),circleMarker:()=>({addTo(){return this}}),marker:()=>({on(){},addTo(){return this}}),divIcon:o=>o,DomEvent:{stopPropagation(){}}};
 const ins=[]; sb.from=()=>({insert:r=>{ins.push(r);return {select:()=>({single:async()=>({data:{id:'n'+ins.length,...r},error:null})})}}});
 MP.list=[{id:'m1',tiles:null}]; MP.cur='m1'; S.currentProject='p1'; MP.vec={k:2}; S.company={id:'c1'};
 MK.layer={clearLayers(){},addLayer(){}}; MK.tmp={clearLayers(){},addLayer(){}}; MK.color='#2563EB';
 mkTool('arrow'); await mkClick({latlng:{lng:10,lat:-20}}); await mkClick({latlng:{lng:110,lat:-70}});
 mkTool('circle'); await mkClick({latlng:{lng:50,lat:-50}}); await mkClick({latlng:{lng:80,lat:-90}});
 $('map-tool-text')||document.body.insertAdjacentHTML('beforeend','<input id="map-tool-text">'); $('map-tool-text').value='Stop'; mkTool('text'); await mkClick({latlng:{lng:5,lat:-6}});
 mkTool('mal'); await mkClick({latlng:{lng:0,lat:0}}); await mkClick({latlng:{lng:60,lat:-80}}); const hint=(document.getElementById('map-tool-hint')||{}).textContent;
 return {kinds:ins.map(r=>r.kind),arrow:ins[0].data,r:ins[1].data.r,t:ins[2].data,col:ins[0].color,n:MK.list.length,fmt:mkFmt(50),fmt2:mkFmt(1500)}});
console.log(JSON.stringify(o),errs);await b.close()})()