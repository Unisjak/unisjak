const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const pid='11111111-1111-4111-8111-111111111111', mid='22222222-2222-4222-8222-222222222222';
 S.projects=[{id:pid,name:'P',status:'aktiv'}]; S.currentProject=pid; MP.list=[{id:mid,name:'T',tiles:{feat:'f.json'}}]; MP.cur=mid;
 let view=null; MP.map={getCenter:()=>({lng:1234.4,lat:-567.6}),getZoom:()=>-1.5,setView:(c,z)=>{view=[c,z]}}; MP.vec={hidden:new Set([2,5]),sched(){}};
 const link=mapShareLink();
 return link.split('?kort=')[1]});
await p.goto('file:///home/claude/unisjak/index.html?kort='+o); await p.waitForTimeout(600);
const o2=await p.evaluate(async(raw)=>{
 const pid='11111111-1111-4111-8111-111111111111', mid='22222222-2222-4222-8222-222222222222';
 S.projects=[{id:pid,name:'P',status:'aktiv'}]; MP.list=[{id:mid,name:'T',tiles:{feat:'f.json'}}];
 let view=null; MP.map={setView:(c,z)=>{view=[c,z]}}; MP.vec={hidden:new Set(),sched(){}}; S.currentProject=null; MP.cur=mid; mapDeepParse();
 const link=raw; const d=MP.deep; mapDeepApply(MP.map,false); mapDeepApply(MP.map,true);
 return {link:link.replace(location.origin,''),d,view,hidden:[...MP.vec.hidden],cleared:MP.deep===null,cur:S.currentProject}},o);
console.log(JSON.stringify(o2),errs);await b.close()})()