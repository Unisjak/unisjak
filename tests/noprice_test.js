const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(()=>{ try{ lpPack(); lpSetPack('komplet'); lpSetPack('bygherre'); lpSetPack('standard'); }catch(e){return 'ERR '+e.message}
 const vis=[...document.querySelectorAll('#lp-priser *')].filter(e=>e.offsetParent!==null||getComputedStyle(e).display!=='none').filter(e=>!e.closest('[data-price]')&&!e.closest('[hidden]')&&!e.closest('.hidden')&&!e.closest('#lp-contact'));
 const txt=vis.map(e=>e.children.length?'':e.textContent).join(' ');
 return {hiddenPrice:[...document.querySelectorAll('[data-price]')].every(e=>getComputedStyle(e).display==='none'), shownNoPrice:[...document.querySelectorAll('[data-noprice]')].every(e=>getComputedStyle(e).display!=='none'), leftPrices:(txt.match(/\d+ kr\./g)||[])}});
console.log(JSON.stringify(o),errs);await b.close()})()
