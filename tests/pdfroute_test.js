const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; let dl=0; const orig=window.saveBytesRaw; window.saveBytesRaw=()=>{dl++};
 let called=null; const pv=window.pdfView; window.pdfView=(b,n)=>{called=n};
 saveBytes(new Uint8Array([1,2,3]),'application/pdf','a.pdf'); r.pdfToViewer=called==='a.pdf'&&dl===0;
 called=null; saveBytes(new Uint8Array([1]),'text/csv','a.csv'); r.csvDownload=called===null&&dl===1;
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
