const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{S.company={name:'Hybel',modules:{plan:'bygherre'}};S.profile={role:'admin',company_id:'c'};S.projects=[{id:'p1',name:'Hovedgade 1',case_number:'101'}];
const cv=document.createElement('canvas');cv.width=800;cv.height=500;const g=cv.getContext('2d');g.fillStyle='#8a8';g.fillRect(0,0,800,500);const url=cv.toDataURL('image/jpeg');
window.mapLoad=async()=>{};MP.list=[{id:'m1',project_id:'p1',name:'Facade nord',fag:'Murer',kind:'Facade',version:'B'},{id:'m2',project_id:'p1',name:'El plan'}];window.mapSignedUrl=async()=>url;
S.photos=[{id:'a',kind:'ks',project_id:'p1',image_path:'x',created_at:'2026-11-01T10:00:00Z',note:'Armering før støbning',category:'Dokumentation'},{id:'b',kind:'ks',project_id:'p1',image_path:'y',created_at:'2026-11-02T10:00:00Z',note:'Isolering'},{id:'c',kind:'materiale',project_id:'p1',created_at:'2026-11-03T10:00:00Z',title:'Beton C25',quantity:'12 m3',location:'Fundament'},{id:'d',kind:'ks',project_id:'p1',handover:true,dev_no:1,note:'Fuge',created_at:'2026-12-01T10:00:00Z'}];
window.photoBytes=async()=>{const b=await fetch(url).then(r=>r.blob());return new Uint8Array(await b.arrayBuffer())};
BG_H.pid='p1';BG_H.ho=null;let out=null;window.saveBytes=(b,m,f)=>{out={n:b.length,f,pages:(new TextDecoder('latin1').decode(b).match(/\/Type \/Page[^s]/g)||[]).length}};
const btn=document.createElement('button');document.body.appendChild(btn);await bgFolderPdf(btn);return out});
console.log(JSON.stringify(r),errs);await b.close()})()
