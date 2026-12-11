const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{ const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.company={name:'T',modules:{invoice:true,price:true}};
 try{ PQ.assets=[];PQ.items=[];PQ.res=[];
 S.profiles=[];for(let i=0;i<100;i++)S.profiles.push({id:'u'+i,full_name:'Medarbejder '+String(i).padStart(3,'0'),role:'svend',active:true,company_id:'c1'});
 PQ.cp=[{id:'p1',name:'Rørlægger',agreement:'x',wage:200,posts:[],paid_hours:1800,sales_hours:1400}]; PQ.pp=[];
 const w=pqWhoHtml(); const d=document.createElement('div'); d.innerHTML=w; document.body.appendChild(d);
 r.rows=d.querySelectorAll('[data-act="pq-w-open"]').length; r.more=/Vis flere \(70\)/.test(w);
 pqWhoFilter('medarbejder 05'); r.f=document.querySelectorAll('#pq-wholist [data-act="pq-w-open"]').length;
 PQ.wq='';PQ.wOpen='u7';PQ.wlim=100;pqWhoRefresh(); r.open=document.querySelectorAll('#pq-wholist select').length>=1;
 WH.res=[];for(let i=0;i<80;i++)WH.res.push({id:'r'+i,name:'Maskine '+i,kind:'maskine',active:true});
 const h=whMachHtml(); r.mach=/Vis flere \(50\)/.test(h)&&/Søg maskine/.test(h);
 }catch(e){r.err=e.message}
 return r});console.log(JSON.stringify(o),errs);await b.close()})()
