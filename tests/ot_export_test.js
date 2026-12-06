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
 S.profiles=[S.profile,{id:'u2',full_name:'Morten',role:'svend',company_id:'c1',active:true}];
 const mk=(d,h)=>({user_id:'u2',work_date:d,hours:h,start_time:'05:00',end_time:'21:30',break_minutes:0,project_id:null});
 const c={time:[mk('2026-10-21',16.5),mk('2026-10-22',12),mk('2026-10-23',7)],abs:[],corr:[]};
 let pdf='ok'; try{ window.saveBytes=()=>{}; payQuickPdf('period','2026-10-21','2026-10-23',c.time,[],'x'); }catch(e){pdf='ERR '+e.message}
 return {pdf,head:payHead().slice(-3),rows:payRows(c,',','iso',false).map(r=>[r[2],r[6]].concat(r.slice(-2)))}});
console.log(JSON.stringify(o),errs);await b.close()})()
