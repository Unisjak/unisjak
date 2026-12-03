const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const o={};[1,5,10,24,25,50].forEach(n=>o['s'+n]=lpTotal('standard',n));[1,10,25,50].forEach(n=>o['k'+n]=lpTotal('komplet',n));
lpSetPack('forsikring');o.fq=document.getElementById('lp-quote-box').classList.contains('hidden');o.fc=document.getElementById('lp-calc-box').classList.contains('hidden');o.line=document.getElementById('lp-price-line').textContent;
lpSetPack('standard');o.sq=document.getElementById('lp-quote-box').classList.contains('hidden');o.line2=document.getElementById('lp-price-line').textContent;o.calc=document.getElementById('lp-calc').textContent;o.tot=document.getElementById('lp-total').textContent;
S.company={modules:{plan:'forsikring'}};o.pl=planOf();o.time=modOn('time');o.ks=modOn('ks');o.conv=modOn('conv');return o});
console.log(JSON.stringify(r),errs);await b.close()})()
