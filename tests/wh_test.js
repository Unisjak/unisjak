const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.company={modules:{hvh:true}};
 r.on=hvhOn();
 document.body.insertAdjacentHTML('beforeend','<div id="hvh-root-pc"></div><div id="share-body"></div><div id="modal-share" class="hidden"></div>');
 S.profiles=[{id:'u1',company_id:'c1',full_name:'Morten Admin',role:'admin',title:'Chef',active:true},{id:'u2',company_id:'c1',full_name:'Jens Rørlægger',role:'svend',title:'Rørlægger',active:true},{id:'u3',company_id:'c1',full_name:'Kasper Fører',role:'svend',title:'Maskinfører',active:true}];
 const T=whToday(), Y=fmtDate(addDays(new Date(),-1));
 S.projects=[{id:'P1',name:'E45 Kolding',case_number:'1',status:'aktiv',company_id:'c1',customer_id:'K1',lat:55.5,lng:9.5,address:'Vej 1'},{id:'P2',name:'Havnen',status:'aktiv',company_id:'c1',customer_id:'K2',lat:55.6,lng:9.6}];
 WH.cust=[{id:'K1',name:'Munck'},{id:'K2',name:'Loxam'}]; WH.res=[{id:'R1',name:'Cat 22 t',driver_id:'u3',active:true}]; WH.loaded=true;
 WH.bk=[{id:'b1',company_id:'c1',project_id:'P1',user_id:'u2',d_from:T,d_to:T},{id:'b2',company_id:'c1',project_id:'P1',resource_id:'R1',d_from:T,d_to:T},{id:'b3',company_id:'c1',project_id:'P2',user_id:'u3',d_from:T,d_to:T}];
 WH.act=[{user_id:'u2',project_id:'P2',work_date:T,src:'timer'}];
 const h=whTodayHtml(); r.today=/Munck/.test(h)&&/Loxam/.test(h)&&/E45 Kolding/.test(h); r.free=/Ikke placeret \(1\)/.test(h);
 r.warnDriver=/Kasper Fører \(fører\) er på Havnen/.test(h); r.warnAct=/Har registreret på Havnen/.test(h);
 r.kpi=/2<span class="text-gray-500 text-base"> af 3/.test(h)&&/1<span class="text-gray-500 text-base"> af 1/.test(h);
 WH.wmode='skema'; const w=whWeekHtml(); r.week=/Folk på sager i ugen/.test(w)&&/data-act="wh-ledige"/.test(w)&&/draggable="true"/.test(w)&&/Rørlægger/.test(w)&&/Cat 22 t/.test(w);
 whOpenSheet({mode:'move',k:'r',id:'R1',ds:T,run:null,per:'day',proj:undefined,withDriver:true,note:''}); const sh=$('share-body').innerHTML; r.sheet=/Flyt føreren \(Kasper Fører\)/.test(sh)&&/Gør ledig/.test(sh)&&/Kun /.test(sh);
 whAct('wh-pick',{p:'P2'}); r.picked=WH.sheet.proj==='P2'; whAct('wh-per',{per:'week'}); r.per=whPeriod(WH.sheet)[1]>=T;
 whAddAct('P1',T); r.add=/Tilføj til E45 Kolding/.test($('share-body').innerHTML); whAct('wh-tog',{k:'u',id:'u1'}); r.tog=WH.sheet.pick.has('u:u1');
 let called=[]; sb.rpc=async(n,a)=>{called.push([n,a]);return {data:null,error:null}}; 
 WH.sheet={mode:'move',k:'r',id:'R1',ds:T,run:null,per:'day',proj:'P2',withDriver:true,note:''}; whReload=async()=>{}; await whSave(); r.saveCalls=called.length===2&&called[0][0]==='wh_place'&&called[1][1].p_user==='u3';
 WH.view='week'; WH.filter=''; { const calls=[]; sb.rpc=async(n,a)=>{calls.push([n,a]);return {data:null,error:null}}; whReload=async()=>{};
 { WH.wmode='sag'; const wx=whWeekHtml(); r.dots=/data-days="[^"]+"/.test(wx)&&/>M<\/span>/.test(wx)&&/>F<\/span>/.test(wx); }
 { WH.wmode='sag'; const ws=whWeekHtml(); r.sag=/data-wh-drop="p:P1"/.test(ws)&&/Jens Rørlægger/.test(ws)&&/Ikke placeret/.test(ws)&&/wh-wmode/.test(ws); WH.wmode='skema'; }
 { WH.wmode='sag'; WH.pick={}; const wd=whWeekHtml(); r.dots2=/data-act="wh-pickday"/.test(wd)&&/Søg person/.test(wd);
  calls.length=0;
  whAct('wh-pickday',{k:'u',id:'u2',day:T}); r.pk1=JSON.stringify(WH.pick)===JSON.stringify({'u:u2':[T]})&&/wh-pickgo/.test(whWeekHtml());
  whAct('wh-pickday',{k:'u',id:'u2',day:T}); r.pk2=whPickCount()===0;
  whAct('wh-pickchip',{k:'u',id:'u2',days:T}); whAct('wh-pickchip',{k:'r',id:'R1',days:T}); r.pk3=whPickCount()===2&&/2 valgt/.test(whWeekHtml());
  whAct('wh-pickgo',{t:'p:P2'}); await new Promise(x=>setTimeout(x,80)); r.pk4=calls.length===2&&calls.every(c=>c[1].p_project==='P2')&&whPickCount()===0; calls.length=0;
  WH.fag='Rørlægger'; const wf=whWeekHtml(); r.fag=/wh-fag/.test(wf)&&!/Cat 22 t/.test(wf)&&/Jens/.test(wf); WH.fag='__u'; const wu=whWeekHtml(); r.fagu=/Jens/.test(wu)&&!/Cat 22 t/.test(wu); WH.fag='__m'; const wm=whWeekHtml(); r.fagm=/Cat 22 t/.test(wm)&&!/Jens/.test(wm); WH.fag=''; WH.ledig=true; const wl=whWeekHtml(); r.ledig=typeof wl==='string'; WH.ledig=false;
  WH.q='jens'; const wq=whWeekHtml(); r.srch=/Jens/.test(wq)&&!/Cat 22 t/.test(wq); WH.q=''; WH.wmode='skema'; }
 const w0=whWeekHtml(); r.selAct=/data-act="wh-sel"/.test(w0)&&!/wh-selgo/.test(w0);
 whAct('wh-sel',{k:'u',id:'u2',ds:T}); const w1=whWeekHtml(); r.tray=/wh-selgo/.test(w1)&&/Havnen/.test(w1)&&/Ikke placeret/.test(w1)&&/Ny sag/.test(w1)&&WH.sel.id==='u2';
 whAct('wh-selgo',{t:'p:P2'}); await new Promise(x=>setTimeout(x,50)); r.moved=calls.length===1&&calls[0][0]==='wh_place'&&calls[0][1].p_project==='P2'&&calls[0][1].p_user==='u2'&&WH.sel===null;
 calls.length=0; const T2=fmtDate(addDays(parseDate(T),2)), T1=fmtDate(addDays(parseDate(T),1)); await whMoveDays('u','u2',[T2,T,T1],'p:P2'); await new Promise(x=>setTimeout(x,50)); const c1=calls.length===1&&calls[0][1].p_from===T&&calls[0][1].p_to===T2; calls.length=0; await whMoveDays('u','u2',[T,T2],'p:P2'); await new Promise(x=>setTimeout(x,50)); r.mdays=c1&&calls.length===2&&calls[1][1].p_from===T2&&calls[1][1].p_to===T2;
 whAct('wh-sel',{k:'u',id:'u2',ds:T}); whAct('wh-selx',{}); r.cancel=WH.sel===null; }
 WH.view='map'; whRender(); await new Promise(x=>setTimeout(x,300)); r.mapRendered=!!document.querySelector('#wh-map .leaflet-marker-icon')||/Kortet kunne ikke/.test($('wh-map')?$('wh-map').innerHTML:'');
 WH.view='week'; WH.filter='K2'; r.filt=!/Jens/.test(whWeekHtml())&&/Kasper/.test(whWeekHtml());
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
