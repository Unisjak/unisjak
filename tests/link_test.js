const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{}; 
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.projects=[{id:'M1',name:'E45',status:'aktiv',company_id:'c1'}];
 const ph={id:'ph1',project_id:'M1',kind:'ks',category:'Afvigelse',dev_no:4,note:'Revne i kantsten',created_at:new Date().toISOString(),user_id:'u1',company_id:'c1'}; S.photos=[ph];
 LN.links=[{id:'L1',status:'active',my_project:'M1',my_role:'entreprenor',other_company:'Vejdirektoratet',other_project:'E45',can_share:true}];
 LN.shared=[]; document.body.insertAdjacentHTML('beforeend','<div id="edit-link-box" class="hidden"></div><div id="share-body"></div>');
 renderEditLink(ph); r.shareBtn=/Del med Vejdirektoratet/.test($('edit-link-box').innerHTML);
 LN.links[0].can_share=false; renderEditLink(ph); r.noShare=/Kun ledere/.test($('edit-link-box').innerHTML); LN.links[0].can_share=true;
 LN.shared=[{photo:{id:'ph1',project_id:'M1',note:'Revne i kantsten',dev_no:4,category:'Afvigelse',image_paths:[]},link_id:'L1',mine:true,from_company:'Munck',from_project:'E45',state:'delt',comments:[],ended:false}];
 renderEditLink(ph); r.badge=/Delt med Vejdirektoratet/.test($('edit-link-box').innerHTML);
 // entreprenør ser "Marker som rettet" på det, VD har delt
 LN.shared[0].mine=false; lnOpen('ph1'); r.rettet=/Marker som rettet/.test($('share-body').innerHTML)&&!/Godkend/.test($('share-body').innerHTML);
 r.panel=/venter på jer/.test(lnPanelHtml());
 LN.shared[0].state='rettet'; lnOpen('ph1'); r.noBtn=!/Marker som rettet/.test($('share-body').innerHTML); r.waiting=!/venter på jer/.test(lnPanelHtml());
 // bygherre-side
 LN.links[0].my_role='bygherre'; lnOpen('ph1'); r.godkend=/Godkend/.test($('share-body').innerHTML)&&/Afvis/.test($('share-body').innerHTML); r.panel2=/venter på jer/.test(lnPanelHtml());
 LN.shared[0].ended=true; lnOpen('ph1'); r.ended=!/Godkend/.test($('share-body').innerHTML)&&!/ln-comment/.test($('share-body').innerHTML);
 r.card=/Inviter bygherre/.test(lnCardHtml(S.projects[0]))&&/Inviter entreprenør/.test(lnCardHtml(S.projects[0]));
 LN.docs=[{id:'d1',name:'Tilsyn.pdf',from_company:'VD',mine:false,created_at:'2026-12-10T08:00:00Z'}]; r.docs=/Delte rapporter og filer/.test(lnPanelHtml())&&/data-act="ln-doc"/.test(lnPanelHtml());
 r.extRow=/Fra Vejdirektoratet/.test(mapListRow({id:'m1',name:'Afvanding',_ext:'Vejdirektoratet',created_at:'2026-12-01T00:00:00Z'},true))&&!/mapEditOpen/.test(mapListRow({id:'m1',name:'Afvanding',_ext:'Vejdirektoratet',created_at:'2026-12-01T00:00:00Z'},true));
 LN.shared[0].state='godkendt'; LN.shared[0].ended=false; LN.shared[0].mine=true; LN.links[0].my_role='entreprenor'; lnOpen('ph1'); r.reopenBtn=/Genåbn punktet/.test($('share-body').innerHTML)&&/lukket automatisk/.test($('share-body').innerHTML);
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
