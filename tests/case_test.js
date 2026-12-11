const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.projects=[{id:'p9',name:'E45 Kolding',case_number:'2001',lat:55.5,lng:9.5,address:null,customer_id:null}];
 window.fetch=async u=>({json:async()=>[{tekst:'Haderslevvej 10, 6000 Kolding',data:{x:9.47,y:55.49,id:'a1'}}]});
 let ins=null, upd=null;
 sb.from=t=>({insert:o=>{ins=o;return {select:()=>({single:async()=>({data:{id:'n1',...o}})})}},update:o=>{upd=o;return {eq:()=>({select:()=>({single:async()=>({data:{id:'p9',...o}})})})}}});
 window.changeProject=()=>{}; window.closeModal=()=>{}; window.scheduleRender=()=>{}; window.renderProjectSelectors=()=>{};
 for (const id of ['new-case-id','new-case-name','new-case-addr','new-case-sug','new-case-loc','new-case-cust','new-case-cust-wrap','new-case-samecust','title-new-place','btn-save-place','modal-case']) { const e=document.getElementById(id); if(e) e.removeAttribute('hidden'); }
 openNewCaseModal();
 document.getElementById('new-case-name').value='E45 Kolding'; document.getElementById('new-case-addr').value='Haderslevvej 10';
 caseAddrType(); await new Promise(x=>setTimeout(x,500));
 r.forslag=document.querySelectorAll('#new-case-sug button').length===1;
 await caseAddrPick(0); r.pick=CASEF.lat===55.49&&CASEF.lng===9.47;
 await saveNewCase(document.createElement('button'));
 r.opret=ins&&ins.address==='Haderslevvej 10, 6000 Kolding'&&ins.lat===55.49&&!('customer_id' in ins);
 openNewCaseModal('p9'); r.redigerFyldt=document.getElementById('new-case-name').value==='E45 Kolding'&&document.getElementById('btn-save-place').textContent==='Gem ændringer';
 document.getElementById('new-case-addr').value='Ny vej 1'; caseAddrType(); await new Promise(x=>setTimeout(x,50)); CASEF.lat=55.1;CASEF.lng=9.1;
 await saveNewCase(document.createElement('button')); r.gem=upd&&upd.address==='Ny vej 1'&&upd.lat===55.1;
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
