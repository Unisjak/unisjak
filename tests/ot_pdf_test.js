const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(()=>{
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'A',active:true};
 S.company={id:'c1',name:'Birn',industry:'haandvaerk',modules:{},overtime_rules:{on:true,start:'07:00',end:'16:00',pause:1,basis:'day',days:[0,1,2,3,4],tiers:[{h:3,pct:50},{h:null,pct:100}],weekend:'tiers',week_norm:37}};
 S.company.allowance_types=[{key:'diaet',label:'Diæt / Ligger ude',kind:'check'},{key:'km',label:'Kørsel',kind:'km'}]; S.profiles=[S.profile,{id:'u2',full_name:'Morten Kampmann',role:'svend',company_id:'c1',active:true}];
 const mk=(d,h,x)=>Object.assign({user_id:'u2',work_date:d,hours:h,start_time:'05:00',end_time:'21:30',break_minutes:0,project_id:null,allowances:{diaet:true,km:120}},x||{});
 const c=[mk('2026-10-21',16.5),mk('2026-10-22',12),mk('2026-10-23',7),mk('2026-10-26',13.5,{is_extra:true})];
 let out=null; window.saveBytes=(b)=>{out=b};
 try{ payQuickPdf('period','2026-10-21','2026-10-26',c,[],'x'); }catch(e){return 'ERR '+e.stack}
 return {len:out&&out.length||0,b64:out?btoa(String.fromCharCode.apply(null,out)):''}});
if(typeof o==='string'){console.log(o,errs)}else{require('fs').writeFileSync('/tmp/claude-0/-home-claude/b9527de1-4d21-53cf-a7bd-e6e7456d8ad6/scratchpad/ot.pdf',Buffer.from(o.b64,'base64'));console.log('pdf bytes',o.len,errs)}
await b.close()})()
