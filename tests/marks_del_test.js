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
 const dels=[]; sb.from=()=>({delete:()=>({eq:async(c,id)=>{dels.push(id);return {error:null};}})});
 let zoom=0; MP.map={getZoom:()=>zoom};
 MK.layer=null; MK.list=[{id:'c1',kind:'circle',data:{c:[100,100],r:50}},{id:'a1',kind:'arrow',data:{a:[300,300],b:[400,300]}}];
 MK.tool='del';
 await mkClick({latlng:{lat:-100,lng:152}}); // 2px fra cirklens kant
 await mkClick({latlng:{lat:-310,lng:350}}); // 10px fra pilen
 await mkClick({latlng:{lat:-900,lng:900}}); // ingen
 return {dels,left:MK.list.length};});
console.log(JSON.stringify(o),errs);await b.close();})();
