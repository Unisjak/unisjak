const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1300,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const o={}; const files=[]; const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const q=()=>{const api={select(){return api},gte(){return api},lte(){return api},eq(){return api},order(){return api},limit(){return api},then(res,rej){return Promise.resolve({data:[],error:null}).then(res,rej)}};return api};
 Object.assign(sb,{from:q,rpc:async()=>({data:'batch1',error:null})}); window.ensureRange=async()=>{}; window.saveBytes=(b,m,f)=>files.push([f,m,b.length]);
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'Test',active:true};S.company={id:'c1',name:'Birn',industry:'haandvaerk',modules:{}};
 S.projects=[{id:'p1',company_id:'c1',name:'Hovedgade',case_number:'1001',status:'aktiv'}];S.currentProject='p1'; S.payReady=true; S.payCorr=[]; S.payExports=[];
 S.approvals=[{user_id:'u2',week_start:'2026-11-30',approved_through:null},{user_id:'u2',week_start:'2026-11-16',approved_through:null}];
 S.time=[{id:'b',user_id:'u2',project_id:'p1',company_id:'c1',work_date:'2026-12-02',start_time:'06:00:00',end_time:'14:00:00',break_minutes:30,hours:7.5},{id:'a',user_id:'u2',project_id:'p1',company_id:'c1',work_date:'2026-11-18',start_time:'06:00:00',end_time:'14:00:00',break_minutes:30,hours:7.5,exported_at:'2026-11-20T10:00:00Z'}];
 S.payOffset=0; renderPayroll();
 o.cardBtns=document.querySelectorAll('#pc-payroll [data-act="open-payexp"],#m-payroll [data-act="open-payexp"]').length;
 o.oldBtns=document.querySelectorAll('[onclick*="openPayExport"]').length;
 document.querySelector('[data-act="open-payexp"]').click(); await wait(400);
 o.open=!$('modal-payexp').classList.contains('hidden'); o.period=$('pe-period').textContent;
 const click=(sel)=>{document.querySelector(sel).click()};
 // csv, lønperiode
 click('#modal-payexp [data-act="pe-dl"][data-mark="0"]'); await wait(400);
 click('#modal-payexp [data-act="pe-set"][data-v="month"]'); await wait(400); o.period2=$('pe-period').textContent;
 click('#modal-payexp [data-act="pe-dl"][data-mark="1"]'); await wait(500);
 click('#modal-payexp [data-act="pe-set"][data-v="pdf"]'); await wait(400); o.pdfBtns=document.querySelectorAll('#modal-payexp [data-act="pe-dl"]').length; o.csvOptsHidden=$('pe-csvopts').classList.contains('hidden');
 click('#modal-payexp [data-act="pe-dl"]'); await wait(500);
 o.files=files;
 click('#modal-payexp [data-act="pe-set"][data-v="csv"]'); await wait(300);
 click('#modal-payexp [data-act="pe-set"][data-v="week"]'); await wait(400); o.week=$('pe-period').textContent;
 click('#modal-payexp [data-act="pe-nav"][data-dir="-1"]'); await wait(300); o.week2=$('pe-period').textContent;
 click('#modal-payexp [data-act="pe-set"][data-v="custom"]'); await wait(400);
 $('pe-from').value='2026-12-01'; $('pe-from').dispatchEvent(new Event('change')); await wait(300); $('pe-to').value='2026-12-03'; $('pe-to').dispatchEvent(new Event('change')); await wait(500);
 o.custom=$('pe-period').textContent; o.rows=document.querySelector('#pe-body').innerText.replace(/\s+/g,' ').slice(0,120);
 click('#modal-payexp [data-act="pe-dl"][data-mark="0"]'); await wait(500); o.files2=files.slice(-1);
 S.profile.role='medarbejder'; renderPayroll(); o.empBtn=document.querySelectorAll('[data-act="open-payexp"]').length;
 return o});
console.log(JSON.stringify(o,null,1),errs);await b.close()})()
