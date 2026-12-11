const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.company={modules:{invoice:true,price:true}};
 ['fak-ov','pc-nav-fak'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove();}); document.body.insertAdjacentHTML('beforeend','<div id="fak-ov" class="hidden"></div><button id="pc-nav-fak"></button>');
 KU.rows=[{id:'K1',name:'Munck',status:'aktiv'}]; KU.loaded=true; PQ.loaded=true; FK.sum=[]; FK.ovTried=true; S.pcView='overview';
 PQ.quotes=[{id:'Q1',no:1,customer_id:'K1',title:'Kloak',status:'sendt',vat_pct:25,sent_at:new Date(Date.now()-9*864e5).toISOString()},{id:'Q2',no:2,customer_id:'K1',title:'Fjernvarme',status:'godkendt',vat_pct:25}];
 PQ.lines=[{quote_id:'Q1',qty:10,cost:100,price:120},{quote_id:'Q2',qty:1,cost:1000,price:1100}];
   fakOvRender(); const h=$('fak-ov').innerHTML; r.shown=!$('fak-ov').classList.contains('hidden')&&/Åbn Fakturering/.test(h)&&/Tilbud i luften/.test(h)&&!/#1 ·/.test(h)&&/afventer svar/.test(h)&&/Intet er klar til fakturering/.test(h);
 r.compact=!/Nyt tilbud/.test(h)&&!/data-act="pq-status"/.test(h); r.full=/Nyt tilbud/.test(pqOverviewHtml())&&/pq-status/.test(pqOverviewHtml());
 S.pcView='fak'; fakOvRender(); r.hidden=$('fak-ov').classList.contains('hidden');
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
