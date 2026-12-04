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
 try{skCheckGeo({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[20,60]}}]});o.badgeo='nej'}catch(e){o.badgeo=e.message.slice(0,30)}
 {const u=skCheckGeo({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[500000,6200000]}}]});o.utm=u.features[0].geometry.coordinates.map(v=>+v.toFixed(2));o.utmRep=SK.lastRep.crs+'/'+SK.lastRep.converted}
 {const g=skCheckGeo({type:'Polygon',coordinates:[[[9,56],[9.001,56],[9.001,56.001],[9,56.001]]]});o.closed=g.features[0].geometry.coordinates[0].length+'/'+SK.lastRep.fixed}
 {const g=skCheckGeo({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Polygon',coordinates:[[[9,56],[9,56]]]}},{type:'Feature',geometry:{type:'Point',coordinates:[9,56]}}]});o.dropped=g.features.length+'/'+SK.lastRep.dropped}
 o.maybe=!!skPasPaa(56.0005,9.00115,30).maybe; o.nearAcc0=!!skPasPaa(56.0005,9.00115,0).near; o.sureIn=skPasPaa(56.0005,9.0005,5).inside; o.edgeMaybe=!!skPasPaa(56.0005,9.00001,20).maybe;
 o.okgeo=skCheckGeo({type:'Polygon',coordinates:[sq]}).features.length;
 SK.at=Date.now();SK.info={};
 switchTab('skov'); await new Promise(r=>setTimeout(r,300));
 const root=skRoot(); o.html=root.innerText.slice(0,200).replace(/\n+/g,' | ');
 o.afdHtml=root.innerHTML.length;SK.tab='afd';SK.sig='';renderSkov();o.feed=/punkter og kontroller/i.test(skRoot().innerText);skNewPt();o.newpt=document.getElementById('skov-modal').innerText.slice(0,60).replace(/\n+/g,' | ');skClose();SK.tab='map';SK.sig='';renderSkov();await new Promise(r=>setTimeout(r,200));o.mapEl=!!document.getElementById('skov-map');
 S.photos=[{id:'a',project_id:'p1',kind:'ks',category:'Afvigelse',title:'Skade på blivende træ',created_at:new Date().toISOString()},{id:'b',project_id:'p1',kind:'ks',category:'Afvigelse',title:'Skade på blivende træ',dev_closed_at:'x',created_at:new Date().toISOString()}];
 skChkOpen('kontrol'); o.auto1=[SKC.d.blivende.r,SKC.d.kvas.r,skChkRes0()]; o.res1=skChkResult({blivende:{r:'afv'}});
 S.photos=[];skChkOpen('kontrol'); o.auto0=skChkRes0(); const mk=(ti,n)=>Array.from({length:n},(_,i)=>({id:ti+i,project_id:'p1',kind:'ks',category:'Afvigelse',title:ti,created_at:new Date().toISOString()}));S.photos=mk('Skade på blivende træ',1);skChkOpen('kontrol');o.b1=[SKC.d.blivende.r,skChkRes0()];S.photos=mk('Skade på blivende træ',2);skChkOpen('kontrol');o.b2=[SKC.d.blivende.r,skChkRes0()];S.photos=mk('Spor 10–25 cm dybt',3);skChkOpen('kontrol');o.s1025=[SKC.d.spordybde.r,skChkRes0()];S.photos=mk('Spor over 25 cm dybt',1);skChkOpen('kontrol'); o.auto3=[SKC.d.spordybde.r,skChkRes0()];
 SKC.pick='godkendt';skChkSync(); o.resText=document.getElementById('skc-res').innerText.replace(/\n/g,' ');
 o.auto=[skAuto(SK_ITEMS[0],1),skAuto(SK_ITEMS[0],2.5),skAuto(SK_ITEMS[2],5)];
 
 S.projects=[{id:'p1',name:'Afd. 12',case_number:'RS-12',company_id:'c1',status:'aktiv'},{id:'p2',name:'Afd. 13',company_id:'c1',status:'aktiv'},{id:'p3',name:'Afd. 14',company_id:'c1',status:'aktiv'}];
 SK.info={p1:{project_id:'p1',entreprenor:'Skov A/S',distrikt:'Himmerland',status:'i_gang',anmeldt_at:'2026-11-30',ankomst_at:'2026-12-02'},p2:{project_id:'p2',entreprenor:'Skov A/S',distrikt:'Himmerland',status:'afsluttet'},p3:{project_id:'p3',entreprenor:'Træ ApS',distrikt:'Midtjylland',status:'planlagt'}};
 SK.checks=[{id:'c1',project_id:'p1',kind:'kontrol',result:'afvigelse',data:{},created_at:new Date().toISOString()},{id:'c2',project_id:'p2',kind:'egen',result:'godkendt',data:{},created_at:new Date().toISOString()}];
 S.photos=[{id:'x1',project_id:'p1',kind:'ks',category:'Afvigelse',created_at:new Date().toISOString()}];
 SK.tab='ov';SK.sig='';renderSkov();await new Promise(r=>setTimeout(r,200));
 const rt=skRoot(); o.ov=rt.innerText.replace(/\n+/g,' | ').slice(0,420); o.ovMap=!!document.getElementById('skov-ov-map');
 const rows=skAll(); o.risks=rows.map(r=>r.risk).join(',');
 o.grp=skGroups(rows,'entr').map(g=>g.k+':'+g.n+'/'+g.rod).join(' ');
 skFlt('entr','Træ ApS'); o.filt=skFilt(skAll()).length; skFlt('entr','');
 o.mgrNav=['nav-skover','pc-nav-skover'].map(i=>document.getElementById(i).style.display);
 // delt entreprenør (eget firma c2, afdeling tilhører c1): må ikke rette eller udføre kontrol
 S.profile={id:'u2',role:'admin',company_id:'c2',name:'Entr'};S.company={id:'c2',industry:'haandvaerk',modules:{plan:'skov'}};S.currentProject='p1';
 o.entr={edit:skEdit('p1'),kont:skKont('p1'),own:skOwnP('p1')};SK.tab='afd';SK.sig='';renderSkov();await new Promise(r=>setTimeout(r,150));
 const he=skRoot().innerHTML; o.entrUI={kontrolBtn:he.includes('data-kind="kontrol"'),egenBtn:he.includes('data-kind="egen"'),ret:he.includes('data-act="skov-info"'),invite:he.includes('share-invite')};
 // gæst (tilsyn): kun læse
 S.profile={id:'u3',role:'gaest',guest_kind:'tilsyn',company_id:'c1',name:'Gæst'};S.company={id:'c1',industry:'haandvaerk',modules:{plan:'skov'}};
 o.gOn=skovOn();SK.tab='afd';SK.sig='';renderSkov();await new Promise(r=>setTimeout(r,150));
 const hg=skRoot().innerHTML; o.gUI={egen:hg.includes('data-kind="egen"'),nyt:hg.includes('data-act="skov-go"'),next:hg.includes('data-act="skov-next"'),ret:hg.includes('data-act="skov-info"'),ov:document.getElementById('nav-skover').style.display};
 o.gNewpt=hg.includes('skov-newpt');
 // almindeligt firma (haandvaerk) inviteret til en Skov-afdeling: ekstra Skov-fane, resten uændret
 S.profile={id:'u4',role:'admin',company_id:'c2',name:'Haandv'};S.company={id:'c2',industry:'haandvaerk',modules:{}};S.skovXFor='u4';S.skovX=true;S.skovPids=['p1'];
 S.projects=[{id:'q1',name:'Egen sag',company_id:'c2',status:'aktiv'},{id:'p1',name:'Afd. 12',case_number:'RS-12',company_id:'c1',status:'aktiv'}];S.currentProject='q1';
 applyIndustry(); const vv=ids=>ids.filter(i=>{const e=document.getElementById(i);return e&&e.style.display!=='none'});
 o.xNav=vv(['nav-home','nav-ks','nav-skov','nav-timer']); o.xCo=skovCo(); o.xOn=skovOn(); o.xHereBefore=skovHere();
 switchTab('skov'); await new Promise(r=>setTimeout(r,250)); o.xProj=S.currentProject; o.xHere=skovHere();
 const hx=skRoot().innerHTML; o.xUI={egen:hx.includes('data-kind="egen"'),kontrol:hx.includes('data-kind="kontrol"'),nyt:hx.includes('skov-newpt'),ret:hx.includes('data-act="skov-info"')};
 switchTab('home'); o.xHome=!document.getElementById('tab-home').classList.contains('hidden');
 S.photos=[{id:'sk1',project_id:'p1',kind:'ks',category:'Afvigelse',title:'Skade på blivende træ',created_at:new Date().toISOString()},{id:'own1',project_id:'q1',kind:'ks',category:'Afvigelse',title:'Egen fejl',created_at:new Date().toISOString()}];
 S.currentProject='p1'; switchTab('ks'); o.xLeft=S.currentProject; o.xKs=photosOf('ks').map(p=>p.id).join(','); S.currentProject='p1'; o.xKsOnSkov=photosOf('ks').length;
 S.currentProject='p1'; let tt=''; const oldT=window.toast; window.toast=m=>{tt=m}; triggerCamera('ks'); window.toast=oldT; o.xCamBlocked=tt;
 S.skovX=false; applyIndustry(); o.xOff=vv(['nav-skov']);
 // offline: kontrol og status køes og vises som ventende
 S.session={user:{id:'u1'}};
 S.profile={id:'u1',role:'admin',company_id:'c1',name:'Test'};S.company={id:'c1',industry:'haandvaerk',modules:{plan:'skov'}};S.projects=[{id:'p1',name:'Afd. 12',case_number:'RS-12',company_id:'c1',status:'aktiv'}];S.currentProject='p1';SK.checks=[];
 for(const it of await offAll('outbox')) await offDel('outbox',it.id);
 Object.defineProperty(navigator,'onLine',{value:false,configurable:true});
 skChkOpen('kontrol'); await skChkSave({disabled:false});
 o.offQ=(await offAll('outbox')).map(i=>i.kind); o.offPend=SK.checks.map(c=>!!c._pending).join(',');
 await offQueue('skov_report',{project_id:'p1',status:'afsluttet'}); SK.info={p1:{project_id:'p1',status:'i_gang'}}; await skPendingApply(); o.offStatus=SK.info.p1.status+','+SK.info.p1._pending;
 SK.checks=[]; await skPendingApply(); o.offReapply=SK.checks.length;
 Object.defineProperty(navigator,'onLine',{value:true,configurable:true});
 for(const it of await offAll('outbox')) await offDel('outbox',it.id);
 // WMS-dialog, eksport, kort-fliser
 S.currentProject='p1'; SK.layers=[{id:'l1',project_id:'p1',name:'Pas På',kind:'pas_paa',geojson:{type:'FeatureCollection',features:[{type:'Feature',properties:{navn:'X'},geometry:{type:'Polygon',coordinates:[[[9.0,56.0],[9.001,56.0],[9.001,56.001],[9.0,56.001],[9.0,56.0]]]}}]}},{id:'w1',project_id:'p1',name:'Luftfoto',kind:'wms',meta:{url:'https://x.dk/wms',layers:'orto'}}];
 o.layersVec=skLayers().length; o.layersWms=skWms().length;
 skWmsModal(); o.wmsModal=!!document.getElementById('skw-u'); skClose();
 S.photos=[{id:'e1',project_id:'p1',kind:'ks',category:'Afvigelse',title:'Skade på blivende træ',lat:56.0003,lng:9.0003,gps_accuracy:12,created_at:new Date().toISOString()}];
 let sv=null; const os=window.saveBytes; window.saveBytes=(b,m,f)=>{sv={m,f,j:JSON.parse(new TextDecoder().decode(b))}}; skExportGj(); window.saveBytes=os; o.exportGj=sv&&[sv.m,sv.j.features.length,sv.j.features.map(f=>f.properties.type).join(','),sv.j.features[1].properties.gps_noejagtighed_m].join('|');
 o.tiles=skTiles({getWest:()=>9.0,getEast:()=>9.01,getNorth:()=>56.01,getSouth:()=>56.0},15).length;
 return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})()
