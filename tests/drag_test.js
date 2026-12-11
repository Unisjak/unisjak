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
 document.body.insertAdjacentHTML('beforeend','<div id="hvh-root-pc"></div><div id="share-body"></div><div id="modal-share" class="hidden"></div>');
 S.profiles=[{id:'u1',company_id:'c1',full_name:'Morten Admin',role:'admin',active:true},{id:'u2',company_id:'c1',full_name:'Jens Rørlægger',role:'svend',active:true},{id:'u3',company_id:'c1',full_name:'Kasper Fører',role:'svend',active:true}];
 const T=whToday();
 S.projects=[{id:'P1',name:'E45 Kolding',status:'aktiv',company_id:'c1',customer_id:'K1'},{id:'P2',name:'Havnen',status:'aktiv',company_id:'c1',customer_id:'K2'}];
 WH.cust=[{id:'K1',name:'Munck'},{id:'K2',name:'Loxam'}]; WH.res=[{id:'R1',name:'Cat 22 t',driver_id:'u3',active:true}]; WH.loaded=true; WH.view='week';
 WH.bk=[{id:'b1',company_id:'c1',project_id:'P1',user_id:'u2',d_from:T,d_to:fmtDate(addDays(new Date(),3))},{id:'b2',company_id:'c1',project_id:'P1',resource_id:'R1',d_from:T,d_to:T},{id:'b3',company_id:'c1',project_id:'P1',user_id:'u3',d_from:T,d_to:T}];
 const dock=whDockHtml(); r.dock=/data-wh-drop="free"/.test(dock)&&/data-wh-drop="new"/.test(dock)&&/data-wh-drop="p:P1"/.test(dock)&&!/data-wh-drop="p:P2"/.test(dock)&&/\+1 sager/.test(dock)&&/Hold en person/.test(dock);
 const wk=whWeekHtml(); r.weekAttrs=/<th data-wh-drag="u:u2"/.test(wk)&&/<td colspan="\d" data-wh-drag="u:u2"/.test(wk);
 let calls=[]; sb.rpc=async(n,a)=>{calls.push(a);return {data:null,error:null}}; whReload=async()=>{};
 // person uden fører-relation: flyt direkte, resten af bookingen (til d_to)
 await whMoveTo('u','u2',T,'p:P2'); r.direct=calls.length===1&&calls[0].p_project==='P2'&&calls[0].p_from===T&&calls[0].p_to===fmtDate(addDays(new Date(),3));
 // maskine med fører: spørg
 calls=[]; await whMoveTo('r','R1',T,'p:P2'); r.asks=calls.length===0&&/Skal Kasper Fører med\?/.test($('share-body').innerHTML);
 await whCommitMove(false); r.noPartner=calls.length===1&&calls[0].p_resource==='R1';
 calls=[]; await whMoveTo('r','R1',T,'p:P2'); await whCommitMove(true); r.both=calls.length===2&&calls[1].p_user==='u3';
 // fører flyttes: spørg om maskine
 calls=[]; await whMoveTo('u','u3',T,'free'); r.asksMachine=/Skal Cat 22 t med\?/.test($('share-body').innerHTML)&&calls.length===0; await whCommitMove(true); r.freeBoth=calls.length===2&&calls.every(c=>c.p_project===null);
 // allerede samme sag: ingen spørgsmål
 calls=[]; await whMoveTo('u','u2',T,'p:P1'); r.same=calls.length===0;
 // ny sag
 let ins=null; const of=sb.from; sb.from=t=>({insert:v=>{ins=[t,v];return {select:()=>({single:()=>Promise.resolve({data:{id:'PN',...v},error:null})})}}});
 await whMoveTo('u','u2',T,'new'); r.newSheet=/Ny sag/.test($('share-body').innerHTML)&&/Opret sag og flyt/.test($('share-body').innerHTML);
 await whNewGo(); r.noName=ins===null; WH.mv.name='Skovvej 12'; WH.mv.cust='K1'; calls=[]; await whNewGo(); r.created=ins&&ins[0]==='projects'&&ins[1].name==='Skovvej 12'&&ins[1].customer_id==='K1'&&calls.length===1&&calls[0].p_project==='PN';
 sb.from=of;
 // pointer: mus-træk fra chip til mål
 WH.view='today'; whRender(); whPtrInit(); calls=[];
 const chip=document.querySelector('[data-wh-drag="u:u3"]'); const tgt=document.querySelector('[data-wh-drop="p:P2"]')||document.querySelector('[data-wh-drop="p:P1"]');
 const pe=(t,el,x,y)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,pointerType:'mouse',button:0,clientX:x,clientY:y}));
 r.hasChip=!!chip&&!!tgt; pe('pointerdown',chip,10,10); pe('pointermove',document,40,40); r.dragging=document.body.classList.contains('wh-dragging')&&!!document.querySelector('.wh-ghost');
 WHP.tgtEl=document.querySelector('[data-wh-drop="free"]'); pe('pointerup',document,40,40); await new Promise(x=>setTimeout(x,50)); r.ghostGone=!document.querySelector('.wh-ghost')&&!document.body.classList.contains('wh-dragging');
 // kort tryk starter ikke træk
 pe('pointerdown',chip,10,10); pe('pointerup',document,10,10); r.shortTap=!document.querySelector('.wh-ghost')&&WHP===null;
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
