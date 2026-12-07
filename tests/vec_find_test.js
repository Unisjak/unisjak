const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const mk=(tx,x,y,li)=>({t:1,li,ci:0,ty:0,bk:-1,x,y,sz:2,rot:0,tx,x0:x,x1:x+10,y0:y,y1:y+10});
 const items=[mk('85004',500,300,0),mk('Brønd 85004 Ø1000',900,100,1),mk('85044',10,10,0),mk('KOTE 12,3',20,20,0)];
 let view=null; const map={getMaxZoom:()=>2,getZoom:()=>-3,setView:(c,z)=>{view=[c,z]},on(){}};
 ['map-find-res','map-find-q','map-feat'].forEach(id=>{const d=document.createElement(id==='map-find-q'?'input':'div');d.id=id;document.body.appendChild(d)});
 MP.vec={items,L:['TA_G_RGN_BronT','X'],C:['#000'],T:[''],B:[],k:1,H:1000,ox:0,oy:0,hidden:new Set([0]),map,sel:null,sched(){}};
 vecFind('85 004'); const r1=[...document.querySelectorAll('#map-find-res [data-fi]')].map(b=>b.innerText.split('\n')[0]);
 vecFind('zzz'); const none=document.getElementById('map-find-res').innerText;
 vecFind('85004'); document.querySelector('#map-find-res [data-fi]').click();
 return {r1,none:none.slice(0,20),view,sel:MP.vec.sel&&MP.vec.sel.tx,unhid:!MP.vec.hidden.has(0)}});
console.log(JSON.stringify(o),errs);await b.close()})()