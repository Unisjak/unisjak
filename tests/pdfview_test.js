const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.setViewportSize({width:1280,height:800});
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.pdfjsLib={getDocument:()=>({promise:Promise.resolve({numPages:2,getPage:async()=>({getViewport:({scale})=>({width:595*scale,height:842*scale}),render:()=>({promise:Promise.resolve()})}),destroy(){}})})};
 await pdfView(new Uint8Array([37,80,68,70]),'Test.pdf'); await new Promise(r=>setTimeout(r,300));
 r.open=!!document.getElementById('pdfview'); r.pages=document.querySelectorAll('#pv-pages>div').length; r.z0=document.getElementById('pv-z').textContent;
 document.getElementById('pv-in').click(); await new Promise(r=>setTimeout(r,100)); r.z1=document.getElementById('pv-z').textContent;
 r.canv=document.querySelectorAll('#pv-pages canvas').length;
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); r.closed=!document.getElementById('pdfview'); return r;});
console.log(JSON.stringify(o),errs);await b.close();})();