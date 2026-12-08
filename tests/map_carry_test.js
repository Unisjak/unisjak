const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const line=(pts,li)=>{const a=[];pts.forEach(q=>a.push(q[0]*100,q[1]*100));return [0,li,0,0,0,10,-1,a]};
 const mkJ=(I,ox)=>({k:1,H:1000,L:['VEJ'],C:['#000'],T:[''],B:[],I,ox,oy:0,crs:'EPSG:25832'});
 const oldJ=mkJ([line([[10,10],[50,10]],0),line([[10,20],[50,20]],0),line([[10,30],[50,30]],0)],0);
 const newJ=mkJ([line([[0,0],[5,5]],0),line([[10,20],[50,20]],0),line([[10,10],[50,10]],0)],0);   // 0=ny, 1=gammel[1], 2=gammel[0]
 const db={marks:[{kind:'arrow',data:{a:[10,900],b:[40,900]},color:'#E11D48',map_id:'old'},{kind:'circle',data:{c:[20,800],r:12},color:'#111',map_id:'old'}],prog:[{item:0,map_id:'old'},{item:2,map_id:'old'}],cells:[{id:'c1',map_id:'old',map_items:[0,1],map_pos:{x:10,y:900},work_date:'2999-01-01'}],ins:{marks:[],prog:[]},upd:[]};
 const q=(t)=>{const st={f:{},op:'select',pl:null};const api={select(){return api},eq(k,v){st.f[k]=v;return api},gte(){return api},limit(){return api},delete(){st.op='delete';return api},insert(x){st.op='insert';st.pl=x;return api},update(x){st.op='update';st.pl=x;return api},
  then(res,rej){let d=[];const T={site_map_marks:'marks',site_map_progress:'prog',plan_cells:'cells'}[t];
   if(st.op==='select')d=db[T].filter(x=>x.map_id===st.f.map_id);
   if(st.op==='insert'){db.ins[T].push(...st.pl);d=null}
   if(st.op==='update'){db.upd.push(st.pl);d=null}
   if(st.op==='delete'){const n=db.marks.length;db.marks=db.marks.filter(x=>x.map_id!==st.f.map_id);d=null}
   return Promise.resolve({data:d,error:null}).then(res,rej)}};return api};
 Object.assign(sb,{from:q}); sb.storage={from:()=>({download:async(path)=>({data:new Blob([JSON.stringify(/^o/.test(path)?oldJ:newJ)]),error:null})})};
 S.profile={id:'u1',role:'admin',company_id:'c1',active:true}; window.mapCompanyId=()=> 'c1'; window.mapProjectId=()=> 'p1';
 const r={}; const msg=await mapCarryOver({id:'old',tiles:{base:'o/',feat:'f.json'}},{id:'new',tiles:{base:'n/',feat:'g.json'}});
 r.msg=msg; r.marks=JSON.stringify(db.ins.marks.map(m=>m.data)); r.prog=JSON.stringify(db.ins.prog.map(x=>x.item)); r.upd=JSON.stringify(db.upd);
 // skjul / fjern
 MK.layer={cleared:0,clearLayers(){this.cleared++}}; MK.list=[{id:'a'}]; mkHideToggle(); r.hide=MK.hide; mkRedraw(); r.noDraw=MK.layer.cleared; mkHideToggle();
 window.confirm=()=>true; MP.list=[{id:'old'}]; MP.cur='old'; window.mapMgr=()=>true; MK.list=db.marks.slice(); await mkClearAll(); r.cleared=MK.list.length+'/'+db.marks.length;
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()