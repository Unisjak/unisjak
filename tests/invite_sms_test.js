const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'A',active:true}; S.company={id:'c1',name:'Birn Transport'};
 S.invitations=[{id:'11111111-1111-4111-8111-111111111111',email:'a@b.dk',full_name:'Ole Hansen',role:'svend',accepted_at:null,profile_id:null}];
 const btn=document.createElement('div'); document.body.appendChild(btn);
 let sent=null; navigator.share=async o=>{sent=o.text};
 await smsInvite('11111111-1111-4111-8111-111111111111');
 const calls=[]; window.fetch=async(u,o)=>{calls.push([u,o&&o.body]);return new Response('{"ok":true}',{status:409})};
 INV.ok=true;INV.id='11111111-1111-4111-8111-111111111111';INV.email='a@b.dk';INV.company='X';
 $('su-name').value='Ole Hansen'; $('su-pass').value='hemmelig123';
 await doSignup(document.createElement('button'));
 return {sent,calls,hasBtn:/sms-inv/.test(document.body.innerHTML)}});
console.log(JSON.stringify(o),errs);await b.close()})()