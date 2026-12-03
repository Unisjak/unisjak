const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{S.company={name:'Hybel',modules:{plan:'bygherre'}};S.profile={role:'admin',company_id:'c'};S.projects=[{id:'p1',name:'Hovedgade 1',case_number:'101'}];
S.photos=[{id:'a',kind:'ks',project_id:'p1',category:'Afvigelse',handover:true,dev_no:1,note:'Fuge i bad mangler',due_date:'2026-12-10',case_assignees:[]},{id:'b',kind:'ks',project_id:'p1',category:'Afvigelse',handover:true,dev_no:2,note:'Maling',dev_closed_at:'2026-12-02T10:00:00Z'},{id:'c',kind:'ks',project_id:'p1',category:'Afvigelse',dev_no:3,note:'Ikke aflevering'}];
BG_H.pid='p1';BG_H.ho=null;const d=document.createElement('div');d.id='bg-handover';document.body.appendChild(d);bgHandoverRender();const o={rows:(d.innerHTML.match(/bgOpenItem/g)||[]).length,btn:/Ny mangel med foto/.test(d.innerHTML),sig:!!$('bgh-sig')};
const c=$('bgh-sig');c.getContext('2d').fillRect(5,5,50,20);const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.8));const b64=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)});
BG_H.ho={buyer_name:'Lars',signed_at:'2026-12-03T12:00:00Z',remind_at:'2027-12-03',signature:b64};bgHandoverRender();let out=null;window.saveBytes=(b,m,f)=>{out={n:b.length,f}};await bgReceiptPdf();o.pdf=out;o.hasForm=!!$('pf-ho-due');
S.hoNew=true;triggerCamera('ks');o.reset=S.hoNew;return o});
console.log(JSON.stringify(r),errs);await b.close()})()
