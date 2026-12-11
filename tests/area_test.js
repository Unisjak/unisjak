const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'svend',company_id:'c1',id:'u1'};
 // strækning ca. 5 km øst-vest ved Kolding, buffer 150 m
 const line=[[55.50,9.40],[55.50,9.47]];
 r.paaLinjen=areaDist(55.5005,9.43,{pts:line})<80;
 r.langtVæk=areaDist(55.52,9.43,{pts:line})>2000;
 r.ende=areaDist(55.50,9.48,{pts:line})>600&&areaDist(55.50,9.48,{pts:line})<800;
 S.projects=[{id:'a',name:'E45 Kolding',status:'aktiv',case_number:'1',area:{pts:line,w:150}},{id:'b',name:'Lille sag',status:'aktiv',area:{pts:[[56.0,10.0]],w:100}},{id:'c',name:'Uden område',status:'aktiv'}];
 S.currentProject='b'; let changed=null, warned=0;
 window.changeProject=id=>{changed=id;S.currentProject=id}; window.toast=()=>{}; window.uiModal=()=>{warned++};
 S.gps={lat:55.5003,lng:9.44,accuracy:10,ts:Date.now()};
 await sagAuto(); r.vaelgerE45=changed==='a';
 S.gps={lat:57.0,lng:10.5,accuracy:10,ts:Date.now()}; SAGAUTO.warned=0; S.currentProject='b'; changed=null;
 await sagAuto(); r.advarerUdenfor=warned===1&&changed===null;
 S.currentProject='c'; warned=0; SAGAUTO.warned=0; await sagAuto(); r.ingenAdvarselUdenOmraade=warned===0;
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
