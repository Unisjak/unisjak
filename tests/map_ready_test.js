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
 S.projects=[{id:'p1',name:'Hovedgade',company_id:'c1'}]; S.currentProject='p1';
 window.mapLoad=async()=>{}; MP.list=[{id:'m1',name:'Situationsplan',file_path:'a.jpg',tiles:null,updated_at:'1'},{id:'m2',name:'Facade',file_path:'b.jpg',tiles:null,updated_at:'1'}];
 let dl=0; window.mapSignedUrl=async()=>'https://x/u'; window.fetch=async()=>{dl++;return {ok:true}};
 const html=mapReadyHtml(); o.before=/Gør klar uden net/.test(html);
 document.body.insertAdjacentHTML('beforeend',html);
 await mapReady(); o.fetched=dl; const r=mapRdyGet('p1'); o.rec=!!r&&r.maps===2; o.after=/Klar uden net/.test(document.getElementById('map-rdy').innerText)||/klar uden net/i.test(document.getElementById('map-rdy').innerText);
 return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})()