const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1300,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const o={}; const wait=ms=>new Promise(r=>setTimeout(r,ms)); const calls=[];
 Object.assign(sb,{rpc:async(n,a)=>{calls.push([n,a]);return {data:null,error:null}}});
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'Munck Admin',active:true};S.company={id:'c1',name:'Munck',industry:'haandvaerk',modules:{}};
 S.projects=[{id:'p1',company_id:'c1',name:'Hovedgade',case_number:'1001',status:'aktiv'}];S.currentProject='p1';
 S.sharedCos=[{project_id:'p1',company_id:'c2',owner_company_id:'c1',status:'active'}];
 S.sharedList=[{project_id:'p1',role:'owner',other_company_id:'c2',owner_name:'Birn Transport'}];
 S.sharedParts=[{project_id:'p1',company_id:'c2',user_id:'x9',features:null}];
 S.profiles=[S.profile]; S.extProfiles=[{id:'x9',full_name:'Ext',title:'Tømrer',phone:'12 34 56 78',company_id:'c2',active:true}]; window.userName=window.userName;
 const h=extPeopleHtml(); o.title=/Tømrer/.test(h)&&/Tømrer/.test(shareOwnerHtml(S.projects[0])); o.clickable=/data-act="ext-open"/.test(h);
 o.ownerChip=/data-act="ext-open"/.test(shareOwnerHtml(S.projects[0]));
 extOpen('x9'); o.modalTitle=/Tømrer/.test($('share-body').innerText)&&/12 34/.test($('share-body').innerText); o.modalOn=document.querySelectorAll('#share-body [data-act="ext-feat"]').length;
 o.allOn=document.querySelectorAll('#share-body .text-emerald-400').length;
 document.querySelector('#share-body [data-act="ext-feat"][data-k="plan"]').click(); await wait(200);
 o.call=calls[0]; o.planOff=S.sharedParts[0].features.plan===false;
 // participant side
 S.session={user:{id:'x9'}}; S.profile={id:'x9',role:'svend',company_id:'c2',full_name:'Ext',active:true};
 S.sharedList=[{project_id:'p1',role:'sub',other_company_id:'c1',owner_name:'Munck'}];
 o.extPlan=canPlan(); o.extTime=myOn('time'); o.extCompact=extOk('compact');
 return o});
console.log(JSON.stringify(o,null,1),errs);await b.close()})()
