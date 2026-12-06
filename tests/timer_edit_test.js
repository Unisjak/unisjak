const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1300,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const o={}; let upd=null;
 const q=(t)=>{const st={f:{}};const api={select(){return api},eq(k,v){st.f[k]=v;return api},single(){return api},update(pl){st.pl=pl;upd=[t,pl,st.f];return api},order(){return api},limit(){return api},
  then(res,rej){return Promise.resolve({data:upd&&upd[1]?Object.assign({},S.time[0],upd[1]):[],error:null}).then(res,rej)}};return api};
 Object.assign(sb,{from:q});
 S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'Test',active:true};S.company={id:'c1',name:'Birn',industry:'haandvaerk',modules:{}};
 S.projects=[{id:'p1',company_id:'c1',name:'Hovedgade',case_number:'1001',status:'aktiv'}];S.currentProject='p1';S.approvals=[];
 S.time=[{id:'t1',user_id:'u2',project_id:'p1',company_id:'c1',work_date:'2026-12-02',start_time:'06:00:00',end_time:'15:30:00',break_minutes:30,hours:9,notes:'x'}];
 renderPcTimersList();
 const row=document.querySelector('#pc-full-timers-list [data-act="timer-edit"]'); o.clickable=!!row; row.click();
 o.open=!document.getElementById('modal-timer').classList.contains('hidden'); o.startVal=$('timer-start').value; o.saveVisible=!$('btn-save-timer').classList.contains('hidden'); o.disabled=$('timer-start').disabled;
 $('timer-end').value='16:30'; calcModalHours(); await saveTimerEntry($('btn-save-timer')); 
 o.upd=JSON.stringify([upd[0],upd[1].hours,upd[1].end_time,upd[2]]);
 // låst for ikke-admin
 S.profile.role='projektchef'; S.approvals=[{user_id:'u2',week_start:'2026-11-30',approved_through:null}]; renderPcTimersList();
 o.lockedNoEdit=!document.querySelector('#pc-full-timers-list [data-act="timer-edit"]');
 S.profile={id:'u2',role:'medarbejder',company_id:'c1',full_name:'Emp',active:true}; S.session={user:{id:'u2'}}; S.approvals=[]; S.projects.push({id:'p2',company_id:'c1',name:'Anden',case_number:'1002',status:'aktiv'}); S.time[0].project_id='p2'; renderPcTimersList(); const r2=document.querySelector('#pc-full-timers-list [data-act="timer-edit"]'); o.empRow=!!r2; r2&&r2.click(); o.empOpen=!$('modal-timer').classList.contains('hidden')&&$('timer-start').value; o.empEnabled=!$('timer-start').disabled; closeModal('modal-timer');
 S.approvals=[{user_id:'u2',week_start:'2026-11-30',approved_through:null}]; renderPcTimersList(); o.empLocked=!document.querySelector('#pc-full-timers-list [data-act="timer-edit"]');
 return o});
console.log(JSON.stringify(o,null,1),errs);await b.close()})()
