const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{
 WEB_FEATURE=true;
 const o={};
 const calls=[]; const rows={sites:null,photos:[]};
 // minimal sb-stub for tabellerne og bøtten
 const q=(t)=>{const st={t,f:{},op:'select',pl:null};const api={select(){return api},eq(k,v){st.f[k]=v;return api},order(){return api},insert(pl){st.op='insert';st.pl=pl;return api},update(pl){st.op='update';st.pl=pl;return api},delete(){st.op='delete';return api},single(){st.one=true;return api},maybeSingle(){st.one=true;return api},
  then(res,rej){calls.push([t,st.op,JSON.stringify(st.pl||st.f)]);let d=null;if(t==='company_websites'){if(st.op==='select')d=rows.sites;if(st.op==='insert'){rows.sites=Object.assign({id:'w1',template:'klassisk',theme:{color:'#FF5500',font:'sans'},sections:{},services:[],is_active:false,domain:null,domain_status:'ingen'},st.pl);d=rows.sites}if(st.op==='update'&&rows.sites){Object.assign(rows.sites,st.pl);d=rows.sites}}
   if(t==='website_photos'){if(st.op==='select')d=rows.photos.slice();if(st.op==='insert'){const n=Object.assign({id:'ph'+(rows.photos.length+1)},st.pl);rows.photos.unshift(n);d=n}if(st.op==='delete')rows.photos=rows.photos.filter(x=>x.id!==st.f.id)}
   return Promise.resolve({data:d,error:null}).then(res,rej)}};return api};
 const up=[];const rm=[];
 sb.auth.getSession=async()=>({data:{session:{access_token:'t'}}}); Object.assign(sb,{from:q,storage:{from:b=>({upload:async(p,bl)=>{up.push(b+':'+p);return{error:null}},remove:async ps=>{rm.push(b+':'+ps.join());return{error:null}},download:async()=>({data:new Blob([new Uint8Array([1,2,3])],{type:'image/jpeg'}),error:null})})}});
 // 1) modul fra / til
 S.profile={id:'u1',role:'admin',company_id:'c1',name:'Test'};S.session={user:{id:'u1',email:'a@b.dk'}};
 S.company={id:'c1',name:'Birn Transport',industry:'haandvaerk',modules:{}};
 o.offOn=webOn(); S.company.modules={website:true}; o.on=webOn(); S.profile.role='projektleder'; o.plOn=webOn(); S.profile.role='admin';
 applyIndustry(); renderChrome(); o.navVis=document.getElementById('pc-nav-web').style.display;
 // 2) opret
 switchPcView('web'); await new Promise(r=>setTimeout(r,200));
 o.setup=/Opret jeres hjemmeside/.test(document.getElementById('web-root').innerText); o.subPrefill=document.getElementById('web-sub').value;
 document.getElementById('web-sub').value='Birn Transport!'; await webCreate(); o.created=rows.sites&&rows.sites.subdomain;
 o.badSub=await (async()=>{WB.site=null;document.getElementById('web-root').innerHTML='<input id="web-sub" value="a">';await webCreate();return calls.filter(c=>c[1]==='insert').length})();
 WB.site=rows.sites; webRender(); o.tabs=[...document.querySelectorAll('#web-root button')].map(b=>b.innerText.trim()).filter(Boolean).slice(0,8).join('|');
 // 3) redigér -> gem
 webTab('indhold'); webSet('trade','Vognmand'); webSet('city','Randers'); await new Promise(r=>setTimeout(r,900));
 o.saved=rows.sites.trade+'/'+rows.sites.city; o.noExtra=!('subdomain' in (JSON.parse(calls.filter(c=>c[0]==='company_websites'&&c[1]==='update').pop()[2])));
 // 3b) forslag + FAQ + ekstra-felter
 window.confirm=()=>true; webTab('indhold'); document.getElementById('web-preset').value='murer'; webPreset(); await new Promise(r=>setTimeout(r,400));
 o.preset=[WB.site.trade,WB.site.headline,WB.site.services.length,(WB.site.extra.faq||[]).length,/Randers/.test(WB.site.headline),/\{by\}/.test(JSON.stringify(WB.site))].join('|'); o.presetSaved=rows.sites.trade;
 webFqAdd(); webFqSet(3,'q','Spørgsmål?'); webFqSet(3,'a','Svar.'); webSetExtra('hours','Man–fre 7–16'); await new Promise(r=>setTimeout(r,900));
 o.extraSaved=JSON.stringify(rows.sites.extra).includes('Man–fre')&&rows.sites.extra.faq.length===4; webFqDel(3); o.fqDel=WB.site.extra.faq.length;
 webTab('udseende'); o.fontOpts=[...document.querySelectorAll('#web-root select option')].map(x=>x.value).join(',');
 // 4) udgiv (confirm -> true)
 window.confirm=()=>true; await webPublish(true); o.pub=rows.sites.is_active; o.draftNote=document.getElementById('web-root').innerText.includes('Åbn siden');
 // 5) send fra KS-punkt
 S.photos=[{id:'e1',project_id:'p1',kind:'ks',category:'Før/efter',title:'Rør lagt',image_paths:['c1/x/1.jpg'],created_at:new Date().toISOString()}];
 S.editPhotoId='e1';PH.idx=0;
 // canvas i headless chrome: createImageBitmap af ugyldig blob fejler -> stub webImg
 window.webImg=async b=>new Blob([new Uint8Array(10)],{type:'image/jpeg'});
 await webSendOpen(); o.modal=!!document.getElementById('web-send');
 document.getElementById('web-send-go').click(); await new Promise(r=>setTimeout(r,200)); o.noConsent=rows.photos.length;
 document.getElementById('web-send-ok').checked=true; document.getElementById('web-send-go').click(); await new Promise(r=>setTimeout(r,300));
 o.sent=rows.photos.length; o.sentRow=rows.photos[0]&&[rows.photos[0].source_entry_id,rows.photos[0].category,rows.photos[0].caption,rows.photos[0].kind,/^c1\/[0-9a-f-]+\.jpg$/.test(rows.photos[0].public_path)].join('|'); o.upPath=up[0]&&/^website-photos:c1\//.test(up[0]);
 o.modalGone=!document.getElementById('web-send');
 // 6) slet billede
 await webPhotoDel(rows.photos[0].id); o.del=rows.photos.length+'/'+rm.length;
 // 7) domæne
 webTab('adresse'); document.getElementById('web-dom').value='https://www.BirnTransport.dk/'; await webDomain(); o.dom=rows.sites.domain+'/'+rows.sites.domain_status;
 // 8) knap kun for admin med modul
 openPhoto('e1'); o.btn=!document.getElementById('btn-edit-web').classList.contains('hidden'); S.company.modules={}; openPhoto('e1'); o.btnOff=!document.getElementById('btn-edit-web').classList.contains('hidden');
 // 9) mobil: nav-knap + fane
 S.company.modules={website:true}; const pcs=document.getElementById('pc-shell'); pcs.style.display='none'; renderChrome(); o.mNav=document.getElementById('nav-web').style.display; switchTab('web'); await new Promise(r=>setTimeout(r,250)); o.mTab=!document.getElementById('tab-web').classList.contains('hidden'); o.mRoot=document.getElementById('web-root-m').innerText.length>50; o.pcRootEmpty=document.getElementById('web-root').innerHTML===''; o.mMore=NAV_ORDER.includes('web'); S.company.modules={}; renderChrome(); o.mOff=document.getElementById('nav-web').style.display;
 return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})()
