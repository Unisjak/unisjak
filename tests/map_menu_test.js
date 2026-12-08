const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 S.profile={id:'u1',role:'admin',company_id:'c1',active:true}; S.projects=[{id:'p1',name:'X',status:'aktiv'}]; S.currentProject='p1';
 window.mapDraw=()=>{}; const root=mapRoot();
 MP.loadedFor='p1'; MP.list=[{id:'a',name:'Situationsplan',fag:'Kloak'},{id:'b',name:'Asfalt',version:'Rev B'},{id:'c',name:'Belægning'}]; MP.cur='a'; MP.mode='view'; MP.view='map'; MP.arch=[];
 const r={}; try{ mapRender(); }catch(e){ r.err=e.message+' '+(e.stack||'').split('\n')[1] } r.len=root.innerHTML.length;
 if(!root.querySelector('#map-menu')) return {err:r.err,len:r.len,head:root.innerHTML.slice(0,200)}; const h=root.innerHTML; r.menu=!!root.querySelector('#map-menu'); r.hidden=root.querySelector('#map-menu').classList.contains('hidden'); r.items=(h.match(/mapPick\(/g)||[]).length; r.noExtraBtn=!/Tegninger<\/button>/.test(h.split('map-menu')[0]);
 mapMenu(); r.open=!root.querySelector('#map-menu').classList.contains('hidden'); mapMenu(false); r.closed=root.querySelector('#map-menu').classList.contains('hidden');
 MP.list=[MP.list[0]]; mapRender(); r.single=!root.querySelector('#map-menu')&&/Tegninger/.test(root.innerHTML);
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()