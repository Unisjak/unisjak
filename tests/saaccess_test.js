const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; S.profile={...(S.profile||{}),is_superadmin:true};
 sb.auth.getSession=async()=>({data:{session:{access_token:'t'}}});
 let calls=[]; window.fetch=async (u,o)=>{const b=JSON.parse(o.body);calls.push(b);return {status:200,json:async()=>b.link?{ok:true,login:b.login,name:'Torben Rasmussen',link:'https://x.supabase.co/auth/v1/verify?token=abc'}:{ok:true,login:'torben@x.dk',name:'Torben Rasmussen'}}};
 window.saAudit=()=>{};
 await saAccess('4fdf9a52-d284-47bd-9640-a0ff9adb634c','Torben ApS');
 r.modal=document.getElementById('ui-modal').innerText.includes('Send ny invitation');
 document.getElementById('sa-acc-login').value='40 12 34 56'; await saAccessGo();
 const t=document.getElementById('sa-acc-text').value;
 r.login=calls[1].login==='4540123456@tlf.unisjak.dk'&&calls[1].link===1;
 r.tekst=t.includes('Hej Torben')&&t.includes('/kom-i-gang')&&t.trim().endsWith('token=abc');
 r.sendtIkke=calls.length===2;
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
