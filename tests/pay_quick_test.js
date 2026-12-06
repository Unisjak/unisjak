const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1300,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const o={}; const files=[];
 const q=()=>{const api={select(){return api},gte(){return api},lte(){return api},eq(){return api},order(){return api},limit(){return api},then(res,rej){return Promise.resolve({data:[],error:null}).then(res,rej)}};return api};
 Object.assign(sb,{from:q}); window.ensureRange=async()=>{}; window.saveBytes=(b,m,f)=>files.push([new TextDecoder().decode(b),f]);
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'Test',active:true};S.company={id:'c1',name:'Birn',industry:'haandvaerk',modules:{}};
 S.projects=[{id:'p1',company_id:'c1',name:'Hovedgade',case_number:'1001',status:'aktiv'}];S.currentProject='p1';
 const per=payPeriod(0), f=fmtDate(per.start), mid=fmtDate(addDays(per.start,2)), mid2=fmtDate(addDays(per.start,3));
 S.approvals=[{user_id:'u2',week_start:fmtDate(mondayOf(parseDate(mid))),approved_through:null},{user_id:'u2',week_start:'2026-11-30',approved_through:null}];
 S.time=[{id:'a',user_id:'u2',project_id:'p1',company_id:'c1',work_date:mid,start_time:'06:00:00',end_time:'15:30:00',break_minutes:30,hours:9},{id:'b',user_id:'u2',project_id:'p1',company_id:'c1',work_date:'2026-12-02',start_time:'06:00:00',end_time:'14:00:00',break_minutes:30,hours:7.5}];
 renderPayroll();
 const btns=[...document.querySelectorAll('[data-act="pay-quick"]')]; o.btns=btns.map(x=>x.innerText.trim());
 btns[0].click(); await new Promise(r=>setTimeout(r,300));
 btns[1].click(); await new Promise(r=>setTimeout(r,300));
 btns[1].click(); await new Promise(r=>setTimeout(r,300));
 o.files=files.map(x=>[x[1],x[0].split('\n').length]); o.row=files[0]&&files[0][0].split('\n')[1];
 document.querySelector('[data-act="pay-qfmt"][data-fmt="pdf"]').click(); o.pdfOn=document.querySelector('[data-act="pay-qfmt"][data-fmt="pdf"]').className; document.querySelector('[data-act="pay-quick"][data-kind="month"]').click(); await new Promise(r=>setTimeout(r,500)); o.names=files.map(x=>x[1]);
 S.profile.role='medarbejder'; renderPayroll(); o.empBtns=document.querySelectorAll('[data-act="pay-quick"]').length;
 return o});
console.log(JSON.stringify(o,null,1),errs);await b.close()})()
