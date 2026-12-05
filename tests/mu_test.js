const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{
 const o={}; const db={mu:[]}; const calls=[];
 const q=(t)=>{const st={t,op:'select',pl:null,f:{}};const api={select(){return api},eq(k,v){st.f[k]=v;return api},order(){return api},limit(){return api},insert(pl){st.op='insert';st.pl=pl;return api},delete(){st.op='delete';return api},
  then(res,rej){let d=[];if(t==='material_usage'){if(st.op==='select')d=db.mu.slice();if(st.op==='insert'){d=st.pl.map((x,i)=>Object.assign({id:'m'+(db.mu.length+i+1),created_at:new Date().toISOString()},x));db.mu=d.concat(db.mu)}if(st.op==='delete'){db.mu=db.mu.filter(x=>x.id!==st.f.id);d=null}}calls.push([t,st.op]);return Promise.resolve({data:d,error:null}).then(res,rej)}};return api};
 sb.auth.getSession=async()=>({data:{session:{access_token:'t'}}}); Object.assign(sb,{from:q});
 S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'Test',active:true};S.company={id:'c1',name:'Birn',industry:'haandvaerk',modules:{}};
 S.projects=[{id:'p1',company_id:'c1',name:'Hovedgade',case_number:'1001',status:'aktiv'}];S.currentProject='p1';
 o.parse=JSON.stringify(parseMatUse('12 stk 45x95 trykimprægneret og tre meter rør 110, bøjning 45'));
 applyIndustry(); renderChrome(); switchPcView('materials'); renderMatUse(); await new Promise(r=>setTimeout(r,400)); o.muOn=muOn(); o.pid=MU.pid;
 o.panel=!!document.querySelector('#mu-root-pc [data-mu="name"]');
 const R=muRoot(); R.querySelector('[data-mu="name"]').value='Strøer 45x95'; R.querySelector('[data-mu="qty"]').value='24,5'; R.querySelector('[data-act="mu-add"]').click(); await new Promise(r=>setTimeout(r,50));
 o.draft=MU.draft.length+'/'+MU.draft[0].qty+'/'+MU.draft[0].unit;
 MU.draft.push({name:'Skruer',qty:2,unit:'pk',source:'foelgeseddel',on:false}); renderMatUse(true);
 document.querySelector('#mu-root-pc [data-act="mu-save"]').click(); await new Promise(r=>setTimeout(r,300));
 o.saved=db.mu.length+'/'+db.mu[0].name+'/'+db.mu[0].qty+'/'+db.mu[0].source+'/'+db.mu[0].company_id+'/'+db.mu[0].project_id;
 o.listed=/24,5 stk/.test(document.getElementById('mu-root-pc').innerText);
 o.favs=MU.favs.length;
 // stemme -> kladde
 await applyVoice('matuse','matuse',parseMatUse('to stk bøjning 110'),'to stk bøjning 110',false); o.voiceDraft=MU.draft.length+'/'+MU.draft[0].qty;
 window.confirm=()=>true; await muDel(db.mu[0].id); o.deleted=db.mu.length;
 // eksport: csv bytes
 db.mu=[{id:'x',project_id:'p1',user_id:'u1',name:'Rør 110',qty:3.5,unit:'m',used_on:'2026-12-05',created_at:'2026-12-05T10:00:00Z',supplier:'Stark'}]; MU.rows=db.mu.slice();
 let got=null; window.saveBytes=(b,m,f)=>{got=[new TextDecoder().decode(b),m,f]}; muExport('csv'); o.csv=got&&got[0].split('\n').slice(0,2).join('|')+'|'+got[2];
 muExport('pdf'); o.pdf=got&&got[1]+'/'+got[2];
 // guest: ingen panel
 S.profile.role='gaest'; renderMatUse(true); o.guestEmpty=document.getElementById('mu-root-pc').innerHTML==='';
 return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})()
