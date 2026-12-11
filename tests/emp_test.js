const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.profiles=[{id:'x',full_name:'Torben',is_draft:false,company_id:'c1',role:'admin',active:true}]; S.empNewRole='svend';
 for (const id of ['emp-n-name','emp-n-email','emp-n-phone','emp-n-lang','emp-n-limit','emp-n-save']) { const e=document.getElementById(id); if(e) e.remove(); }
 document.body.insertAdjacentHTML('beforeend','<input id="emp-n-name" value="Anders"><input id="emp-n-email" value="a@b.dk"><input id="emp-n-phone" value="12 34 56 78"><select id="emp-n-lang"><option>da</option></select><p id="emp-n-limit"></p><button id="emp-n-save"></button>');
 let sent=0, last=''; window.toast=m=>{r.t=m}; window.draftInvite=async(i,e,sm)=>{sent++;last=e+'|'+sm}; window.closeModal=()=>{};
 sb.rpc=async()=>({data:'p1'}); window.renderTeam=()=>{}; sb.from=()=>({update:()=>({eq:()=>({select:()=>({maybeSingle:async()=>({data:null})})})}),select:()=>({eq:()=>({maybeSingle:async()=>({data:{id:'p1',full_name:'Anders'}})})})});
 await empCreate(); r.opretSenderIkke=sent===0&&S.draftHint&&S.draftHint.p1==='a@b.dk';
 document.getElementById('emp-n-email').value='a@b.dk'; await empCreate('mail'); r.mailSender=sent===1&&last==='a@b.dk|false'; try{await empCreate(true)}catch(e){r.err=e.message}; r.smsBrugerTelefon=sent===2&&/^\+?45?\d|^\d/.test(last)&&last.endsWith('|true')&&last.startsWith('4512345678@');
 r.last=last; return r});
console.log(JSON.stringify(o),errs);await b.close()})()
