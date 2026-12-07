const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={L:typeof L};
 const par=document.createElement('div'); par.style.cssText='position:fixed;left:0;top:0;width:360px;height:500px;position:relative'; document.body.appendChild(par);
 const el=document.createElement('div'); el.id='map-canvas'; el.style.cssText='height:500px;width:360px'; par.appendChild(el);
 const fit=mapFit([{px:0,py:0,lat:55,lng:10},{px:1000,py:0,lat:55,lng:10.0156}]);
 r.north=mapNorthAng(fit,{width:1000,height:800});
 const fit2=mapFit([{px:0,py:1000,lat:55,lng:10},{px:0,py:0,lat:55.009,lng:10}]); r.north2=mapNorthAng(fit2,{width:1000,height:800});
 window.L={point:(x,y)=>({x,y}),DomEvent:{disableClickPropagation(){}}};
 let pans=[],drag='on'; const map={invalidateSize(){},dragging:{enable(){drag='on'},disable(){drag='off'}},panBy(d){pans.push(d)}}; MP.map=map; DeviceOrientationEvent.requestPermission=undefined;
 const fit3=mapFit([{px:0,py:0,lat:55,lng:10},{px:1000,py:0,lat:55.009,lng:10}]); r.northRight=Math.round(mapNorthAng(fit3,{width:1000,height:800}));
 mapCompassBtn(el,fit); r.btn=!!$('map-compass'); await mapRotStart(); r.on=ROT.on; r.w=el.style.width; r.drag=drag;
 mapRotHeading({webkitCompassHeading:90}); r.ang=ROT.ang; r.tf=el.style.transform;
 const bb=el.getBoundingClientRect(); const c0=map.mouseEventToContainerPoint({clientX:bb.left+bb.width/2,clientY:bb.top+bb.height/2}); r.center=[Math.round(c0.x),Math.round(c0.y),ROT.D/2];
 const c1=map.mouseEventToContainerPoint({clientX:bb.left+bb.width/2+100,clientY:bb.top+bb.height/2}); r.right=[Math.round(c1.x-c0.x),Math.round(c1.y-c0.y)];
 ROT.drag.ts({touches:[{clientX:100,clientY:100}]}); ROT.drag.tm({touches:[{clientX:100,clientY:150}]}); r.pan=pans[0].map(Math.round);
 mapRotStop(); r.off=!ROT.on; r.restored=el.style.transform===''&&el.style.width==='360px'; r.drag2=drag; r.deleted=!Object.prototype.hasOwnProperty.call(map,'mouseEventToContainerPoint');
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()