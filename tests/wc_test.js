const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1',full_name:'Torben',phone:'11223344'}; S.session={user:{id:'u1'}};
 S.profiles=[{id:'u1',full_name:'Torben',role:'admin',active:true},{id:'e1',full_name:'Anders Clausen',role:'svend',active:true,phone:'12345678'},{id:'e2',full_name:'Mette J',role:'svend',active:true}];
 S.projects=[{id:'p1',name:'E45 Kolding',case_number:'2001',status:'aktiv',address:'Haderslevvej 10, 6000 Kolding',lat:55.49,lng:9.47}]; S.currentProject='p1'; S.members=[];
 let ins=[], mem=0; sb.from=t=>({insert:o=>{ if(t==='work_cards') ins.push(o); else mem++; return {select:()=>({single:async()=>({data:{id:'c'+ins.length,created_at:new Date().toISOString(),...o}})})}}, select:()=>({order:()=>({limit:async()=>({data:ins.map((o,i)=>({id:'c'+(i+1),created_at:new Date().toISOString(),...o}))})})})});
 window.toast=()=>{};
 wcNew('e1'); r.modal=!!document.getElementById('wc-proj')&&document.querySelector('.wc-who:checked').value==='e1';
 document.querySelectorAll('.wc-who').forEach(x=>{x.checked=true}); document.querySelector('.wc-who[value="u1"]').checked=false;
 document.getElementById('wc-task').value='Dræn'; await wcSend();
 r.to=ins.length===2&&ins[0].sag_address.includes('Kolding')&&ins[0].with_text==='Mette J'&&mem===2;
 const links=[...document.querySelectorAll('#wc-out a')].map(a=>a.getAttribute('href')); r.sms=links.length===2&&links[0].startsWith('sms:12345678')&&links[0].includes('body=')&&links[1].startsWith('sms:');
 // medarbejdersiden
 S.session={user:{id:'e1'}}; WC.rows=[{id:'c1',user_id:'e1',d_from:fmtDate(new Date()),sag_name:'E45 Kolding',sag_address:'Haderslevvej',sag_lat:55.49,sag_lng:9.47,meet_time:'07:00',task:'Dræn',contact_phone:'11223344',contact_name:'Torben',project_id:'p1',ack_at:null}];
 wcShowMine(); const m=document.getElementById('ui-modal').innerText; r.kort=m.includes('E45 Kolding')&&m.includes('Dræn')&&m.includes('Forstået');
 r.links=!!document.querySelector('#ui-modal a[href^="tel:"]')&&!!document.querySelector('#ui-modal a[href*="google.com/maps"]');
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
