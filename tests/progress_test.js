const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',active:true};
 const ln=(x0,y0,x1,y1,i)=>({t:0,li:0,ci:0,z:0,ty:0,r:0,bk:-1,i,px:new Float64Array([x0,x1]),py:new Float64Array([y0,y1]),x0:Math.min(x0,x1),x1:Math.max(x0,x1),y0:Math.min(y0,y1),y1:Math.max(y0,y1)});
 const items=[ln(0,0,200,0,5),ln(0,0,200,0,0),ln(200,0,400,0,1),ln(400,0,600,0,2),ln(400,0,400,300,3),ln(600,0,800,0,4)];
 const ins=[],dels=[]; sb.from=()=>({insert:async rows=>{ins.push(...rows);return {error:null}},delete:()=>({eq:()=>({in:async(c,a)=>{dels.push(...a);return {error:null}}})})});
 const map={getZoom:()=>0,getSize:()=>({x:1000,y:600}),containerPointToLatLng:a=>({lng:a[0],lat:-a[1]})};
 MP.list=[{id:'m1',width:1000,height:1000}];MP.cur='m1';S.currentProject='p1';
 MP.vec={items,L:['x'],C:['#000'],T:[''],B:[],k:2,H:1000,W:1000,ox:0,oy:0,hidden:new Set(),map,sched(){},done:new Set(),psel:new Set(),assets:[],assetBy:new Map()};
 const par=document.createElement('div');const el=document.createElement('div');el.id='map-canvas';par.appendChild(el);document.body.appendChild(par);
 MK.tool='prog';
 MP.vec.pwhole=false; progPick({latlng:{lng:100,lat:-3}}); r.sel1=[...MP.vec.psel]; MP.vec.pwhole=true;
 progExpand(); r.exp=[...MP.vec.psel].sort();   // 0,1 (stopper ved krydset ved x=400... linje1 ender ved 400 hvor 2 og 3 mødes)
 await progSave(true); r.ins=ins.map(x=>x.item); r.done=[...MP.vec.done];
 progPick({latlng:{lng:100,lat:-3}}); await progSave(false); r.dels=dels; r.done2=[...MP.vec.done];
 r.panel=!!document.getElementById('map-prog');
 MK.tool=null; progPanel(); r.panelGone=!document.getElementById('map-prog');
 return r;});
console.log(JSON.stringify(o),errs);await b.close();})();
