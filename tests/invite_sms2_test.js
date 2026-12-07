const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'A',active:true}; S.company={id:'c1',name:'Birn'};
 S.profiles=[S.profile,{id:'d1',role:'svend',company_id:'c1',full_name:'Ole',is_draft:true,active:true}]; S.invitations=[];
 const id='11111111-1111-4111-8111-111111111111'; let sent=null; navigator.share=async o=>{sent=o.text};
 sb.rpc=async(n)=>{ if(n==='invite_draft_employee') S.invitations=[{id,profile_id:'d1',email:'o@x.dk',full_name:'Ole',accepted_at:null}]; return {data:null,error:null}};
 sb.from=()=>{const q={select:()=>q,is:()=>q,order:()=>Promise.resolve({data:S.invitations,error:null})};return q};
 const h=draftControls(S.profiles[1]);
 await draftInvite('d1','o@x.dk',true);
 return {btn:/draft-sms/.test(h),sent}});
console.log(JSON.stringify(o),errs);await b.close()})()