const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{S.company={name:'Hybel',modules:{plan:'bygherre'}};S.profile={role:'admin',company_id:'c'};S.projects=[{id:'p1',name:'Hovedgade 1',case_number:'101'}];S.photos=[];
BG_H.pid='p1';BG_H.items=[{id:'i1',text:'Fuge i bad',fag:'Køkken og bad',due_date:'2026-12-10',created_at:'x'},{id:'i2',text:'Maling',done_at:'2026-12-02T10:00:00Z',created_at:'x'}];BG_H.ho=null;
const d=document.createElement('div');d.id='bg-handover';document.body.appendChild(d);bgHandoverRender();const o={canvas:!!$('bgh-sig'),rows:(d.innerHTML.match(/bgItemToggle/g)||[]).length};
const c=$('bgh-sig');c.getContext('2d').fillRect(5,5,50,20);
const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.8));const b64=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)});
BG_H.ho={buyer_name:'Lars Køber',signed_at:'2026-12-03T12:00:00Z',remind_at:'2027-12-03',signature:b64};bgHandoverRender();o.signed=/Hent kvittering/.test(d.innerHTML);
let out=null;window.saveBytes=(b,m,f)=>{out={n:b.length,m,f}};await bgReceiptPdf();o.pdf=out;return o});
console.log(JSON.stringify(r),errs);await b.close()})()
