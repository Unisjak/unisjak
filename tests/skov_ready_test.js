const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{
 const o={};
 S.profile={id:'u1',role:'admin',company_id:'c1',name:'Test'};S.company={id:'c1',industry:'haandvaerk',modules:{plan:'skov'}};
 S.projects=[{id:'p1',name:'Afd. 12',company_id:'c1'}]; S.currentProject='p1'; SK.info={p1:{project_id:'p1'}};
 let n=0; window.fetch=async u=>{ if(String(u).includes('tile.openstreetmap')){n++; return {ok:true}} return {ok:true,json:async()=>({}),text:async()=>''} };
 SK.bounds={isValid:()=>true,pad(){return this},getWest:()=>9.5,getEast:()=>9.505,getNorth:()=>55.505,getSouth:()=>55.5};
 window.skovEnsure=async()=>{}; 
 const pr=S.projects[0]; o.before=/Gør klar til skoven/.test(skReadyHtml(pr));
 await skReady(); o.tilesFetched=n>0; const rec=skRdyGet('p1'); o.rec=!!rec&&rec.tiles===n; o.after=/Klar uden net/.test(skReadyHtml(pr))&&/Opdatér/.test(skReadyHtml(pr));
 return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})()