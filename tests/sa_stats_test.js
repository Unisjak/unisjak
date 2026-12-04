const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{S.sa=S.sa||{};S.sa.ov={customers:[],mail:{},users_total:21};S.sa.stats={companies:4,users:21,guests:3,in_trial:3,new7:1,new30:4,guest_signups:2,plans:{komplet:{companies:3,users:20},bygherre:{companies:1,users:1}}};
const h=saOvHtml();const o={tiles:/Virksomheder i alt/.test(h),pakke:/Pr\. pakke/.test(h),std0:/Standard<\/td><td[^>]*>0/.test(h),udv20:/Udvidet<\/td><td[^>]*>3<\/td><td[^>]*>20/.test(h)};
localStorage.setItem('unisjak_src','Direkte');o.src=localStorage.getItem('unisjak_src');return o});
console.log(JSON.stringify(r),errs);await b.close()})()
