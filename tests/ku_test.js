const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{
 const o={}; const db={cu:[],pj:[]}; 
 const q=(t)=>{const st={t,op:'select',pl:null,f:{},inn:null};const api={select(){return api},single(){st.single=true;return api},eq(k,v){st.f[k]=v;return api},in(k,v){st.inn=v;return api},order(){return api},limit(){return api},insert(pl){st.op='insert';st.pl=pl;return api},update(pl){st.op='update';st.pl=pl;return api},delete(){st.op='delete';return api},
  then(res,rej){let d=[];if(t==='customers'){if(st.op==='select')d=db.cu.slice();if(st.op==='insert'){d=Object.assign({id:'k'+(db.cu.length+1)},st.pl);db.cu.push(d)}if(st.op==='update'){const i=db.cu.findIndex(x=>x.id===st.f.id);db.cu[i]=Object.assign(db.cu[i],st.pl);d=db.cu[i]}if(st.op==='delete'){db.cu=db.cu.filter(x=>x.id!==st.f.id);d=null}}if(t==='projects'&&st.op==='update'){db.pj.push([st.inn,st.pl.customer_id]);d=null}return Promise.resolve({data:d,error:null}).then(res,rej)}};return api};
 sb.auth.getSession=async()=>({data:{session:{access_token:'t'}}}); Object.assign(sb,{from:q});
 window.confirm=()=>true;
 S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'Test',active:true};S.company={id:'c1',name:'Birn',industry:'haandvaerk',modules:{}};
 S.projects=[{id:'p1',company_id:'c1',name:'Hovedgade',case_number:'1001',status:'aktiv'},{id:'p2',company_id:'c1',name:'Torvet',status:'aktiv'}];S.currentProject='p1';
 applyIndustry(); renderChrome(); o.on=kuOn(); switchPcView('kunder'); await new Promise(r=>setTimeout(r,300));
 o.navShown=document.getElementById('pc-nav-kunder').style.display!=='none';
 o.empty=/Ingen kunder endnu/.test(document.getElementById('ku-root-pc').innerText);
 document.querySelector('#ku-root-pc [data-act="ku-new"]').click(); await new Promise(r=>setTimeout(r,50)); o.clickNew=!!KU.edit; const R=kuRoot(); const g=k=>R.querySelector('[data-ku="'+k+'"]');
 g('name').value='Munck Havne A/S'; g('cvr').value='1234 5678'; g('city').value='Kolding'; g('contact_name').value='Lars'; g('payment_days').value='30';
 R.querySelector('[data-ku-p="p2"]').checked=true;
 document.querySelector('#ku-root-pc [data-act="ku-save"]').click(); await new Promise(r=>setTimeout(r,100)); o.saved=db.cu.length+'/'+db.cu[0].name+'/'+db.cu[0].cvr+'/'+db.cu[0].payment_days+'/'+db.cu[0].company_id+'/'+db.cu[0].kind;
 o.assigned=JSON.stringify(db.pj)+'/'+S.projects[1].customer_id;
 o.listed=/Munck Havne/.test(document.getElementById('ku-root-pc').innerText)&&/1 sag/.test(document.getElementById('ku-root-pc').innerText);
 kuQ('kolding'); o.search=kuFilt().length; kuQ('xyz'); o.search2=kuFilt().length; kuQ('');
 kuOpen('k1'); o.edit=/Munck Havne/.test(document.getElementById('ku-root-pc').innerText)&&document.querySelector('[data-ku-p="p2"]').checked;
 kuNew(); const R2=kuRoot(); R2.querySelector('[data-ku="name"]').value='Dubletten'; R2.querySelector('[data-ku="cvr"]').value='abc'; await kuSave(); o.badCvr=db.cu.length;
 KU.edit=null; let got=null; window.saveBytes=(b,m,f)=>{got=[new TextDecoder().decode(b),f]}; kuCsv(); o.csv=got&&got[0].split('\n')[1]+'|'+got[1];
 kuOpen('k1'); await kuDel(); o.deleted=db.cu.length+'/'+S.projects[1].customer_id;
 S.sharedCos=[{project_id:'p1',company_id:'x1',status:'active'}]; S.sharedList=[{project_id:'p1',role:'owner',other_company_id:'x1',owner_name:'Birn Transport'}];
 KU.edit=null; kuRender(); o.txt=document.getElementById('ku-root-pc').innerText.slice(0,200); o.inv=JSON.stringify(kuInvited()); o.invBlock=/inviterede uden kundekort/i.test(document.getElementById('ku-root-pc').innerText)&&/Birn Transport/.test(document.getElementById('ku-root-pc').innerText);
 const bt=document.querySelector('[data-act="ku-inv"]'); bt.click(); await new Promise(r=>setTimeout(r,50)); o.invForm=KU.edit&&KU.edit.name+'/'+KU.edit.kind+'/'+KU.edit.linked_company_id;
 o.dbg=JSON.stringify(KU.edit); await kuSave(); o.invSaved=db.cu.length+'/'+(db.cu[0]&&db.cu[0].linked_company_id)+'/'+kuInvited().length;
 S.profile.role='medarbejder'; o.empOff=!kuOn(); 
 return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})()