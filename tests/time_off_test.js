const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'A',active:true}; S.company={id:'c1',name:'M',modules:{plan:'komplet',time:false}};
 applyIndustry();
 const vis=id=>{const e=document.getElementById(id);return e?getComputedStyle(e).display!=='none':null};
 const hb=document.querySelector('#tab-home button[onclick*="openTimerModal"]');
 return {nav:vis('nav-timer'),pc:vis('pc-nav-timers'),homeBtn:hb?hb.style.display:'none?',homeBtns:[...document.querySelectorAll('#tab-home > button')].map(b=>b.style.display+'|'+b.innerText.trim().slice(0,12))}});
console.log(JSON.stringify(o),errs);await b.close()})()