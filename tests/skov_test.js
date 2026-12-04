const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{
 const o={};
 S.profile={id:'u1',role:'admin',company_id:'c1',name:'Test'};S.company={id:'c1',industry:'haandvaerk',modules:{plan:'skov'}};
 S.projects=[{id:'p1',name:'Afd. 12',case_number:'RS-12',company_id:'c1'}];S.currentProject='p1';
 SK.at=Date.now(); o.on=skovOn(); applyIndustry(); const vis=ids=>ids.filter(i=>{const e=document.getElementById(i);return e&&e.style.display!=='none'}); o.navM=vis(['nav-conv','nav-home','nav-ks','nav-timer','nav-materials','nav-tasks','nav-cal','nav-contacts','nav-conv','nav-plan','nav-map','nav-skov','nav-skmap','nav-skkon','nav-skpkt']); o.navP=vis(['pc-nav-overview','pc-nav-timers','pc-nav-ks','pc-nav-materials','pc-nav-skov','pc-nav-skmap','pc-nav-skkon','pc-nav-skpkt']); o.body=document.body.classList.contains('skov-mode'); o.kpi=getComputedStyle(document.getElementById('pc-kpis')).display; o.view=S.pcView; o.tab=S.mobTab; switchPcView('overview'); o.redir=S.pcView; switchPcView('skpkt'); o.title=document.getElementById('pc-header-title').textContent; o.pcnav=document.getElementById('pc-nav-skpkt').className.includes('sidebar-active'); o.place=placeW();
 const sq=[[9.0,56.0],[9.001,56.0],[9.001,56.001],[9.0,56.001],[9.0,56.0]];
 SK.layers=[{id:'l1',project_id:'p1',name:'Pas På',kind:'pas_paa',geojson:{type:'FeatureCollection',features:[{type:'Feature',properties:{navn:'Fortidsminde'},geometry:{type:'Polygon',coordinates:[sq]}}]}}];
 o.in=skPasPaa(56.0005,9.0005); o.near=skPasPaa(56.0005,9.00115); o.far=skPasPaa(56.01,9.01);
 try{skCheckGeo({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[500000,6200000]}}]});o.badgeo='nej'}catch(e){o.badgeo=e.message.slice(0,30)}
 o.okgeo=skCheckGeo({type:'Polygon',coordinates:[sq]}).features.length;
 SK.at=Date.now();SK.info={};
 switchTab('skov'); await new Promise(r=>setTimeout(r,300));
 const root=skRoot(); o.html=root.innerText.slice(0,200).replace(/\n+/g,' | ');
 o.afdHtml=root.innerHTML.length;SK.tab='kon';SK.sig='';renderSkov();o.kon=skRoot().innerText.slice(0,80);o.pkt=(SK.tab='pkt',SK.sig='',renderSkov(),skRoot().innerText.slice(0,70));SK.tab='map';SK.sig='';renderSkov();await new Promise(r=>setTimeout(r,200));o.mapEl=!!document.getElementById('skov-map');
 skChkOpen('kontrol'); SKC.d.blivende={v:3,r:'afv'}; o.res1=skChkResult({blivende:{r:'afv'}});
 SK_ITEMS.forEach(i=>{SKC.d[i.k]=SKC.d[i.k]||{r:'ok'}}); o.res2=skChkResult(SKC.d);
 skChkSync(); o.resText=document.getElementById('skc-res').innerText.replace(/\n/g,' ');
 o.auto=[skAuto(SK_ITEMS[0],1),skAuto(SK_ITEMS[0],2.5),skAuto(SK_ITEMS[2],5)];
 return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})()
