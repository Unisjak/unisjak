const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1200);
const o=await p.evaluate(async()=>{
 let n=0; window.mapReady=async()=>{n++}; window.hasMap=()=>true;
 S.started=true; S.offline=false; S.projects=[{id:'p1',name:'X',case_number:'1'}]; S.currentProject='p1'; window.curProj=()=>S.projects[0];
 const res={};
 try{localStorage.removeItem(mapRdyKey('p1'))}catch(e){}
 await mapAutoReady(); res.first=n;
 localStorage.setItem(mapRdyKey('p1'),JSON.stringify({at:new Date().toISOString()})); await mapAutoReady(); res.recent=n;
 localStorage.setItem(mapRdyKey('p1'),JSON.stringify({at:new Date(Date.now()-13*3600e3).toISOString()})); await mapAutoReady(); res.old=n;
 localStorage.removeItem(mapRdyKey('p1')); Object.defineProperty(navigator,'connection',{value:{saveData:true},configurable:true}); await mapAutoReady(); res.saveData=n;
 return res});
console.log(JSON.stringify(o),errs);await b.close()})()
