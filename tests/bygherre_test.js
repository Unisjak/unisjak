const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const rows=[{id:'P',parent_id:null,kind:'projekt',name:'E45 Kolding',entreprenorer:[]},{id:'E1',parent_id:'P',kind:'entreprise',name:'Jord og vej',case_number:null,entreprenorer:['Munck'],open_dev:3,red:1,yellow:2,overdue:0,oldest_open:'2026-11-20',closed_30:4,rounds_30:1},{id:'E2',parent_id:'P',kind:'entreprise',name:'Broer',entreprenorer:[],open_dev:0,red:0,yellow:0,overdue:0,closed_30:0,rounds_30:0}];
 const db={ins:[],upd:[]}; const q=t=>{const st={op:'select',f:{}};const api={select(){return api},eq(k,v){st.f[k]=v;return api},order(){return api},limit(){return api},maybeSingle(){st.one=true;return api},single(){st.one=true;return api},insert(x){st.op='insert';st.pl=x;return api},update(x){st.op='update';st.pl=x;return api},
  then(res,rej){let d=[];if(st.op==='insert'){const r=Object.assign({id:'n'+db.ins.length,started_at:new Date().toISOString(),created_at:new Date().toISOString()},st.pl);db.ins.push([t,st.pl]);d=r}
   if(st.op==='update'){db.upd.push([t,st.pl]);d=Object.assign({id:st.f.id,title:'Tilsyn',project_id:'E1',started_at:new Date().toISOString(),created_by:'u1'},st.pl)}
   return Promise.resolve({data:d,error:null}).then(res,rej)}};return api};
 Object.assign(sb,{from:q,rpc:async(n)=>({data:n==='bygherre_overview'?rows:null,error:null})});
 S.profile={id:'u1',role:'admin',company_id:'c1',active:true,full_name:'Test'}; S.company={id:'c1',name:'Vejdirektoratet',modules:{plan:'bygherre',projekter:true}};
 S.projects=[{id:'E1',name:'Jord og vej',company_id:'c1',parent_id:'P'}]; S.photos=[{id:'a',project_id:'E1',kind:'ks',category:'Afvigelse',note:'Skade på kantsten',dev_no:1,round_id:'n0',created_at:'2026-12-09T10:00:00Z'},{id:'b',project_id:'E1',kind:'ks',category:'Sikkerhed',safety_level:'roed',safety_no:2,note:'Åbent hul',round_id:'n0',created_at:'2026-12-09T10:05:00Z'}];
 window.scheduleRender=()=>{}; const r={}; r.projOn=projOn();
 await bpLoad(true); let h=bgHousesHtml(); r.html=/E45 Kolding/.test(h)&&/Jord og vej/.test(h)&&/Munck/.test(h)&&/bg-red-500/.test(h)&&/Broer/.test(h)&&/bg-emerald-500/.test(h);
 r.tot=(h.match(/text-red-400">(\d+)</)||[])[1];
 BP.open='E1'; BP.rounds.E1=[]; h=bgHousesHtml(); r.legend=/Prikken viser sikkerhed/.test(h)&&/Skal handles på/.test(h)&&/Skade på kantsten/.test(h); r.row=/onclick="bgOpenHouse\('E1'\)"/.test(h)&&!/Sådan gør du et tilsyn/.test(h); r.exp=/Start tilsyn/.test(h)&&/Inviter entreprenør/.test(h);
 mergeRow(S.projects,{id:'P',kind:'projekt',name:'x'}); r.noProj=!S.projects.some(x=>x.id==='P');
 window.bgOpenHouse=()=>{}; await bpRoundStart('E1'); r.round=S.round&&S.round.project_id; r.bar=!!document.getElementById('bp-round-bar');
 h=bgHousesHtml(); r.endBtn=/Afslut tilsyn/.test(h);
 let got=null; window.saveBytes=(b,m,f)=>{got=[b.length,f]}; await bpRoundEnd(); r.ended=!S.round; r.barGone=!document.getElementById('bp-round-bar'); r.pdf=got&&got[1];
 await bpRoundPdf('n0',{id:'n0',title:'Tilsyn 09-12',project_id:'E1',started_at:'2026-12-09T09:00:00Z',created_by:'u1'}); r.pdf2=got[0]>500;
 await bpReportPdf('P'); r.rep=got[1]; 
 const e=document.createElement('input'); e.id='bp-np'; e.value='Nyt'; document.body.appendChild(e); await bpNewProject(); r.np=JSON.stringify(db.ins.filter(x=>x[0]==='projects').map(x=>[x[1].kind,x[1].name]));
 const e2=document.createElement('input'); e2.id='bp-ne-P'; e2.value='Belysning'; document.body.appendChild(e2); await bpNewEnt('P'); r.ne=JSON.stringify(db.ins.filter(x=>x[0]==='projects').map(x=>[x[1].kind,x[1].parent_id]).slice(-1));
 window.refreshGps=()=>{}; window.show=()=>{}; window.closeModal=()=>{}; window.changeProject=()=>{}; S.gps=null;
 if(!document.getElementById('new-case-name')){const w=document.createElement('div');w.innerHTML='<div><input id="new-case-id"></div><div><input id="new-case-name"></div>';document.body.appendChild(w);}
 openNewCaseModal(); const sel=document.getElementById('new-case-parent'); r.parentSel=!!sel&&sel.options.length===1&&sel.value==='P';
 document.getElementById('new-case-name').value='Støjskærme'; await saveNewCase({disabled:false}); const last=db.ins.filter(x=>x[0]==='projects').slice(-1)[0]; r.newCase=JSON.stringify([last[1].kind,last[1].parent_id]); r.noZones=!db.ins.some(x=>x[0]==='plan_zones');
 r.lbl=projLabel({id:'E1',name:'Jord og vej',parent_id:'P'});
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()