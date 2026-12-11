const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.projects=[];
 let ins=null; sb.from=t=>({insert:o=>{ins=o;return {select:()=>({single:async()=>({data:{id:'n1',...o}})})}}});
 let chg=0; window.changeProject=()=>{chg++}; window.closeModal=()=>{}; window.scheduleRender=()=>{}; window.renderProjectSelectors=()=>{};
 KU.rows=[{id:'k1',name:'Munck',address:'Nyborg'}]; KU.loaded=true; window.kuOn=()=>true;
 document.body.insertAdjacentHTML('beforeend','<div id="ku-root-pc"></div>');
 KU.edit={...KU.rows[0]}; KU.sel=new Set(); kuRender();
 r.knap=document.getElementById('ku-root-pc').innerHTML.includes('data-act="ku-newcase"');
 openNewCaseModal(null,'k1');
 r.kunde=document.getElementById('new-case-cust').value==='k1';
 document.getElementById('new-case-name').value='E45 Kolding'; document.getElementById('new-case-id').value='45';
 await saveNewCase(document.getElementById('btn-save-place'));
 r.ins=ins&&ins.customer_id==='k1'; r.ikkeValgt=chg===0; r.sel=KU.sel.has('n1');
 r.vist=document.getElementById('ku-root-pc').innerHTML.includes('E45 Kolding');
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
