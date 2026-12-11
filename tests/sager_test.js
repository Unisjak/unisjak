const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.session={user:{id:'u1'}};
 S.profiles=[{id:'u1',full_name:'Torben',role:'admin',active:true},{id:'e1',full_name:'Anders',role:'svend',active:true}];
 S.projects=[{id:'p1',company_id:'c1',name:'E45 Kolding',case_number:'2001',status:'aktiv',address:'Trianglen 13, 6000 Kolding',area:{pts:[[55.5,9.4]],w:150}},{id:'p2',company_id:'c1',name:'Gammel',status:'afsluttet'}]; S.members=[{project_id:'p1',user_id:'e1'}]; S.currentProject='p1';
 const sg=teamHtml('sager'), ind=teamHtml(); r.a=sg.includes('Alle ');r.b=sg.includes('Trianglen 13');r.c=sg.includes('arbejdsområde');r.d=sg.includes('toggle-member');
 r.sagerHarOversigt=sg.includes('Alle ')&&sg.includes('Trianglen 13')&&sg.includes('arbejdsområde')&&sg.includes('toggle-member');
 r.indstillingerUdenSager=!ind.includes('toggle-member')&&!ind.includes('data-act="new-project"')&&ind.includes('Din profil');
 r.menu=!!document.getElementById('pc-nav-sager')&&!!document.getElementById('nav-sager')&&!!document.getElementById('pc-sager-root')&&!!document.getElementById('mobile-sager-root');
 r.titel=document.getElementById('pc-nav-admin').innerText.trim()==='Indstillinger';
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
