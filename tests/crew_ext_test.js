const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'A',active:true};
 S.profiles=[S.profile,{id:'u2',role:'svend',company_id:'c1',full_name:'Simon - Daniel Madsen',active:true}];
 S.extProfiles=[{id:'x9',role:'admin',company_id:'c2',full_name:'Morten Kampmann',title:'Rørlægger',active:true}];
 S.sharedParts=[{project_id:'p1',company_id:'c2',user_id:'x9'}]; S.sharedList=[{project_id:'p1',role:'owner',other_company_id:'c2',owner_name:'Birn Transport'}];
 U.tab='crews'; U.crews=[{id:'k1',name:'Simon og Morten',active:true}]; U.crewMembers=[];
 renderUgManage(); return [...document.querySelectorAll('[data-act="ug-crew-member"]')].map(x=>x.innerText)});
console.log(o,errs);await b.close()})()
