const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 Object.defineProperty(navigator,'userAgent',{get:()=>'iPhone Mobile',configurable:true});
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1',full_name:'Torben',phone:'11223344'}; S.session={user:{id:'u1'}};
 S.profiles=[{id:'u1',full_name:'Torben',role:'admin',active:true},{id:'e1',full_name:'Anders Clausen',role:'svend',active:true,phone:'12345678'},{id:'e2',full_name:'Mette J',role:'svend',active:true}];
 S.projects=[{id:'p1',name:'E45 Kolding',case_number:'2001',status:'aktiv',address:'Haderslevvej 10, 6000 Kolding',lat:55.49,lng:9.47}]; S.currentProject='p1'; S.members=[];
 let ins=[], mem=0; sb.from=t=>({insert:o=>{ if(t==='work_cards') ins.push(o); else mem++; return {select:()=>({single:async()=>({data:{id:'c'+ins.length,created_at:new Date().toISOString(),...o}})})}}, select:()=>({order:()=>({limit:async()=>({data:ins.map((o,i)=>({id:'c'+(i+1),created_at:new Date().toISOString(),...o}))})})})});
 window.toast=()=>{};
 S.profiles.push({id:'d1',full_name:'Draft Dan',role:'svend',active:true,is_draft:true}); wcNew('e1'); r.draft=[...document.querySelectorAll('.wc-who')].some(x=>x.value==='d1'); r.modal=!!document.getElementById('wc-proj')&&document.querySelector('.wc-who:checked').value==='e1';
 document.querySelectorAll('.wc-who').forEach(x=>{x.checked=true}); document.querySelector('.wc-who[value="u1"]').checked=false; document.querySelector('.wc-who[value="d1"]').checked=false;
 document.getElementById('wc-task').value='Dræn'; await wcSend();
 r.to=ins.length===2&&ins[0].sag_address.includes('Kolding')&&ins[0].with_text==='Mette J'&&mem===2;
 const links=[...document.querySelectorAll('#wc-out a')].map(a=>a.getAttribute('href')); r.sms=links.length===2&&links[0].startsWith('sms:12345678')&&links[0].includes('body=')&&links[1].startsWith('sms:');
 // medarbejdersiden
 S.session={user:{id:'e1'}}; WC.rows=[{id:'c1',user_id:'e1',d_from:fmtDate(new Date()),sag_name:'E45 Kolding',sag_address:'Haderslevvej',sag_lat:55.49,sag_lng:9.47,meet_time:'07:00',task:'Dræn',contact_phone:'11223344',contact_name:'Torben',project_id:'p1',ack_at:null}];
 wcShowMine(); const m=document.getElementById('ui-modal').innerText; r.kort=m.includes('E45 Kolding')&&m.includes('Dræn')&&m.includes('Forstået');
 r.links=!!document.querySelector('#ui-modal a[href^="tel:"]')&&!!document.querySelector('#ui-modal a[href*="google.com/maps"]');
 // ret + bilag
 S.session={user:{id:'u1'}}; let upd=null, rem=null, upl=0;
 WC.rows=[{id:'c1',user_id:'e1',project_id:'p1',d_from:'2026-12-14',meet_time:'07:00',sag_name:'E45',created_by:'u1',created_at:new Date().toISOString(),ack_at:'x',files:[{path:'c1/c1/a.pdf',name:'a.pdf',type:'application/pdf'},{path:'c1/c1/b.pdf',name:'b.pdf',type:'application/pdf'}]}];
 sb.from=t=>({update:o=>{upd=o;return {eq:()=>({select:()=>({single:async()=>({data:{id:'c1',user_id:'e1',...o}})})})}},select:()=>({order:()=>({limit:async()=>({data:WC.rows})})})});
 sb.storage={from:()=>({remove:async p=>{rem=p;return {}},upload:async()=>{upl++;return {}}})};
 wcNew(null,'c1'); r.retFyldt=document.getElementById('wc-time').value==='07:00'&&document.querySelectorAll('#wc-keep button').length===2;
 WCF.keep.splice(1,1); wcKeepRender(); document.getElementById('wc-task').value='Ny opgave'; await wcSend();
 r.retGemt=upd&&upd.task==='Ny opgave'&&upd.ack_at===null&&!!upd.edited_at&&upd.files.length===1&&rem&&rem[0]==='c1/c1/b.pdf';
 document.body.insertAdjacentHTML('beforeend','<div id="wc-root-pc"></div><div id="wc-root-m"></div>');
 S.session={user:{id:'u1'}}; WC.rows=[{id:'c9',user_id:'e1',created_by:'u1',created_at:new Date().toISOString(),d_from:fmtDate(new Date()),sag_name:'E45',ack_at:null,files:[]}];
 wcRender(); const t=document.getElementById('wc-root-pc').innerText; r.view=t.includes('Nyt arbejdskort')&&t.includes('E45')&&t.includes('ikke læst')&&!!document.getElementById('pc-nav-wc')&&!!document.getElementById('nav-wc')&&!!document.getElementById('tab-wc')&&!!document.getElementById('pc-view-wc');
 S.profile.role='admin'; WC.rows.push({id:'c8',user_id:'e2',created_by:'u1',created_at:new Date().toISOString(),d_from:fmtDate(addDays(new Date(),1)),sag_name:'E45',ack_at:'2026-12-11T10:00:00Z',files:[]}); wcRender(); let tt=document.getElementById('wc-root-pc').innerText; r.oversigt=tt.includes('Ikke læst')&&tt.includes('I dag')&&tt.includes('I morgen')&&tt.includes('Send på SMS'); WCV.f='ulaest'; wcRender(); r.filter=!document.getElementById('wc-root-pc').innerText.includes('I morgen'); WCV.f='alle'; S.profile.role='admin'; S.company={...(S.company||{}),modules:{hvh:true}}; const bk=[{user_id:'e2',project_id:'p1',d_from:fmtDate(addDays(new Date(),2)),d_to:fmtDate(addDays(new Date(),5))},{user_id:'e1',project_id:'p1',d_from:fmtDate(addDays(new Date(),1)),d_to:fmtDate(addDays(new Date(),5))}]; const q={not:()=>q,gte:()=>q,lte:()=>q,limit:async()=>({data:bk})}; sb.from=()=>({select:()=>q}); WC.rows=WC.rows.filter(c=>c.id!=='c9'); await wcLoadMissing(); const mt=document.getElementById('wc-root-pc').innerText; r.mangler=mt.includes('Mangler arbejdskort (2)'); document.querySelector('[data-act=wc-miss]').click?.(); wcNew('e2',null,{project:'p1',date:'2026-12-20'}); r.forudfyldt=document.getElementById('wc-date').value==='2026-12-20'&&document.querySelector('.wc-who:checked').value==='e2'; S.profile.role='svend'; wcRender(); r.medarb=!document.getElementById('wc-root-m').innerText.includes('Nyt arbejdskort')&&document.getElementById('wc-root-m').innerText.includes('Dine arbejdskort');
 S.profile.role='admin'; Object.defineProperty(navigator,'userAgent',{get:()=>'Windows Chrome',configurable:true}); wcRender(); r.pcSms=document.getElementById('wc-root-pc').innerHTML.includes('wc-pcsms')&&!document.getElementById('wc-root-pc').innerHTML.includes('href="sms:'); wcNew(); r.pcNote=document.getElementById('ui-modal').innerText.includes('Du sidder på pc'); return r});
console.log(JSON.stringify(o),errs);await b.close()})()
