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
 // minimal Leaflet-stub med events
 const mkL=()=>{const h={};return{on(n,f){(h[n]=h[n]||[]).push(f);return this},off(n,f){h[n]=(h[n]||[]).filter(x=>x!==f);return this},fire(n,e){(h[n]||[]).slice().forEach(f=>f(e))}}};
 const lay=()=>Object.assign(mkL(),{addTo(){return this},setLatLngs(v){this.ll=v},setBounds(v){this.b=v},getLatLng(){return this.p},setLatLng(p){this.p=p}});
 const grp=lay(); grp.removeLayer=()=>{}; const handles=[];
 window.L={layerGroup:()=>Object.assign(lay(),{removeLayer(){}}),polygon:()=>lay(),rectangle:()=>lay(),divIcon:o=>o,marker:(ll,o)=>{const m=lay();m.p={lat:ll[0],lng:ll[1]};handles.push(m);return m},DomEvent:{disableClickPropagation(){},disableScrollPropagation(){}}};
 const map=Object.assign(mkL(),{getZoom:()=>0,getContainer:()=>document.body,dragging:{disable(){},enable(){}},removeLayer(){},addLayer(){}});
 MP.map=map; MP.vec={k:2,H:1000,items:[],L:[],C:[],T:[],B:[],hidden:new Set(),sched(){}};
 MP.list=[{id:'m1',name:'x',width:1000,height:1000,tiles:null}]; MP.cur='m1';
 const par=document.createElement('div'); const el=document.createElement('div'); el.id='map-canvas'; par.appendChild(el); document.body.appendChild(par);
 Object.assign(L,{layerGroup:()=>{const g=lay(); g.addTo=()=>g; g.removeLayer=()=>{}; return g;}});
 prStart();
 const r={draw:PR.draw}; 
 map.fire('mousedown',{latlng:{lat:-100,lng:100}}); map.fire('mousemove',{latlng:{lat:-300,lng:500}}); map.fire('mouseup',{latlng:{lat:-300,lng:500}});
 r.sel=PR.sel; r.drawAfter=PR.draw; r.hs=PR.hs.length;
 const A=prArea(); r.A=A; r.asp=+((A.x1-A.x0)/(A.y1-A.y0)).toFixed(3); r.land=prLand();   // 400x200 -> liggende, A3 297/ (420-..)
 // træk hjørne 2 (x1,y1) til (700,500)
 PR.hs[2].p={lat:-500,lng:700}; PR.hs[2].fire('drag',{target:PR.hs[2]}); r.sel2=PR.sel;
 // flyt midte
 const mv=PR.hs[4]; mv.fire('dragstart',{}); mv.p={lat:-(PR.sel.y0+PR.sel.y1)/2-10,lng:(PR.sel.x0+PR.sel.x1)/2+20}; mv.fire('drag',{target:mv}); r.sel3=PR.sel;
 PR.land=false; r.portrait=prLand(); PR.land=null;
 prScale(500); r.scaleSel=PR.sel; r.txt=document.getElementById('map-pscale').textContent;
 prStop(); r.off=!PR.on;
 return r;});
console.log(JSON.stringify(o),errs);await b.close();})();
