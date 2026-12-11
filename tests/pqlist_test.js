const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{ const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.company={name:'T',modules:{invoice:true,price:true}};
 try{
 PQ.assets=[];PQ.cp=[];PQ.res=[];PQ.items=[];
 for(let i=0;i<200;i++)PQ.assets.push({id:'a'+i,kind:i%5==0?'bil':'maskine',name:(i%2?'Komatsu ':'Volvo ')+i,posts:i%3?[{label:'Diesel',amount:100,per:'time'}]:[],use_days:21,hours_day:7.4});
 const h=pqAssetsHtml(); const d=document.createElement('div'); d.innerHTML=h; document.body.appendChild(d);
 r.rows=d.querySelectorAll('#pq-aslist [data-act="pq-as-open"]').length; r.more=/Vis flere \(160\)/.test(h); r.search=!!d.querySelector('#pq-asq');
 pqAsFilter('komatsu 1'); r.filtered=document.querySelectorAll('#pq-aslist [data-act="pq-as-open"]').length;
 PQ.asQ='';PQ.asF='mangler';pqAsRefresh(); r.miss=document.querySelectorAll('#pq-aslist [data-act="pq-as-open"]').length;
 PQ.asF='alle';PQ.asQ='volvo 100';PQ.asOpen='a100';pqAsRefresh(); r.editor=!!document.querySelector('#pq-aslist [data-act="pq-as-dup"]')&&document.querySelectorAll('#pq-aslist [data-act="pq-as-open"][data-id=""]').length>=1;
 }catch(e){r.err=e.message}
 return r});console.log(JSON.stringify(o),errs);await b.close()})()
