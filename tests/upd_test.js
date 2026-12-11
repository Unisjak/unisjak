const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; let reloaded=0; const real=location.reload;
 // location.reload kan ikke overskrives; test via banner og updBusy
 UPD.pending=true; UPD.last=Date.now();
 document.body.insertAdjacentHTML('beforeend','<input id="tinp">'); document.getElementById('tinp').focus();
 r.optaget=(await updBusy())===true;
 await updApply(true); r.banner=!!document.getElementById('upd-banner');
 document.getElementById('tinp').blur(); r.fri=(await updBusy())===false;
 updBanner(false); r.vaek=!document.getElementById('upd-banner');
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
