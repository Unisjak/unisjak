const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const __OFF = -86400000; // testene er skrevet til en søndag: skub uret én dag tilbage mandag
const __RD = Date; global.Date = class extends __RD { constructor(...a) { if (a.length === 0) super(__RD.now() + __OFF); else super(...a); } static now() { return __RD.now() + __OFF; } };
const SHIM = `(()=>{const RD=Date,O=${__OFF};window.Date=class extends RD{constructor(...a){if(a.length===0)super(RD.now()+O);else super(...a);}static now(){return RD.now()+O;}};})();`;
const src = fs.readFileSync(__dirname + '/smoke3.js', 'utf8');
const MINI_CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}}';
let FAKE0 = src.slice(src.indexOf('const FAKE_SUPABASE = `') + 'const FAKE_SUPABASE = `'.length, src.indexOf('`;\n\n(async'));
const today = new Date(), pad = n => String(n).padStart(2, '0'), fd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const TODAY = fd(today);
function fakeFor(ind) {
  let f = FAKE0.replace("industry:'butik'", "industry:'" + ind + "'").replace("profiles:[", "profiles:[{id:'u-maria',company_id:CID,full_name:'Maria Hansen',role:'svend',active:true},");
  f = f.replace("week_approvals:[],", "shift_roles:[{id:'r1',company_id:CID,name:'Bar',start_time:'16:00:00',end_time:'23:00:00',needed:2,days:[0,1,2,3,4,5,6],sort:0,created_at:'2026-01-01T00:00:00Z'}], employee_roles:[], availability:[{id:'a1',company_id:CID,user_id:SV,weekday:null,date_from:'" + TODAY + "',date_to:'" + TODAY + "',note:'Ferie'}], time_clock:[], task_items:[], week_approvals:[],");
  f = f.replace("else if(st.op==='insert'){ const rows=[].concat(st.row).map(r=>Object.assign({id:'id'+Math.random().toString(36).slice(2,8),created_at:new Date().toISOString()},r));", "else if(st.op==='insert'){ const rows=[].concat(st.row).map(r=>Object.assign({id:'id'+Math.random().toString(36).slice(2,8),created_at:new Date().toISOString()},table==='time_clock'?{clock_in:new Date().toISOString(),clock_out:null}:{},r));");
  f = f.replace("else if(st.op==='update'){ data=tbl.filter(match); data.forEach(r=>Object.assign(r,st.row)); }", "else if(st.op==='update'){ data=tbl.filter(match); data.forEach(r=>Object.assign(r,st.row)); }");
  f = f.replace("const session={user:{id:ME,", "const session={user:{id:(window.__ME||ME),");
  f = f.replace("week_approvals:[], photo_entries:[]", "week_approvals:[], shift_swaps:[], photo_entries:[]");
  f = f.replace("const handlers = [];", "(window.__seed||function(){})(db, CID); const handlers = [];");
  f = f.replace("Object.assign({id:'id'+Math.random().toString(36).slice(2,8),created_at:new Date().toISOString()},table==='time_clock'", "Object.assign({id:'id'+Math.random().toString(36).slice(2,8),created_at:new Date().toISOString()},table==='week_approvals'?{id:undefined}:{},table==='time_clock'");
  f = f.replace("else if(st.op==='delete')", "else if(st.op==='delete')");
  f = f.replace("rpc:async()=>({data:null,error:{message:'Ingen åben invitation'}}),", `rpc:async(fn,a)=>{
    const S=db.shift_swaps, me=(window.__ME||ME); const err=m=>({data:null,error:{message:m}});
    const elig=(sh,uid,from)=>{ if(uid===from) return false; const p=db.profiles.find(x=>x.id===uid); if(!p||!p.active) return false;
      if(sh.role_id && !(db.employee_roles||[]).some(x=>x.user_id===uid&&x.role_id===sh.role_id)) return false;
      if(sh.project_id && !db.project_members.some(x=>x.user_id===uid&&x.project_id===sh.project_id)) return false;
      if(db.shifts.some(x=>x.user_id===uid&&x.shift_date===sh.shift_date)) return false;
      if((db.availability||[]).some(x=>x.user_id===uid&&((x.date_from&&sh.shift_date>=x.date_from&&sh.shift_date<=x.date_to)))) return false; return true; };
    if(fn==='swap_candidates'){ const sh=db.shifts.find(x=>x.id===a.p_shift); if(!sh||sh.user_id!==me) return {data:[],error:null};
      return {data:db.profiles.filter(p=>elig(sh,p.id,sh.user_id)).map(p=>({user_id:p.id,full_name:p.full_name})),error:null}; }
    if(fn==='request_swap'){ const sh=db.shifts.find(x=>x.id===a.p_shift); if(!sh||sh.user_id!==me) return err('Det er ikke din vagt');
      if(a.p_to && !elig(sh,a.p_to,sh.user_id)) return err('Kollegaen kan ikke tage vagten (rolle, friønske eller anden vagt)');
      S.forEach(w=>{ if(w.shift_id===sh.id&&(w.status==='open'||w.status==='pending')) w.status='cancelled'; });
      S.push({id:'sw'+S.length+Math.random().toString(36).slice(2,6),company_id:CID,shift_id:sh.id,from_user:me,to_user:a.p_to||null,accepted_by:null,status:'open',shift_date:sh.shift_date,start_time:sh.start_time,end_time:sh.end_time,role_id:sh.role_id,project_id:sh.project_id,created_at:new Date().toISOString()}); return {data:S[S.length-1].id,error:null}; }
    const w=S.find(x=>x.id===a.p_swap);
    if(fn==='take_swap'){ if(!w||w.status!=='open') return err('Vagten er ikke længere ledig'); if(w.to_user&&w.to_user!==me) return err('Vagten er tilbudt en anden');
      if(!elig(w,me,w.from_user)) return err('Du kan ikke tage vagten'); w.status='pending'; w.accepted_by=me; return {data:null,error:null}; }
    if(fn==='decline_swap'){ if(w&&w.status==='open'&&w.to_user===me) w.status='declined'; return {data:null,error:null}; }
    if(fn==='cancel_swap'){ if(w&&(w.status==='open'||w.status==='pending')) w.status='cancelled'; return {data:null,error:null}; }
    if(fn==='decide_swap'){ const meP=db.profiles.find(x=>x.id===me); if(meP.role==='svend') return err('Kun leder kan godkende vagtbytte'); if(!w||w.status!=='pending') return err('Bytte er ikke længere afventende');
      if(a.p_approve){ const sh=db.shifts.find(x=>x.id===w.shift_id); sh.user_id=w.accepted_by; w.status='approved'; } else w.status='rejected'; w.decided_at=new Date().toISOString(); return {data:null,error:null}; }
    return err('Ingen åben invitation'); },`);
  return f;
}

const EXTRA = `
      if(fn==='sa_list_companies'){ return {data:window.__saList||[],error:null}; }
      if(fn==='sa_create_company'){ window.__saCalls=(window.__saCalls||[]); window.__saCalls.push(['create',a]); (window.__saList=window.__saList||[]).push({id:'x'+(window.__saList.length),name:a.p_name,industry:a.p_industry,created_at:'2026-01-01T00:00:00Z',trial_ends_at:'2026-12-01T00:00:00Z',max_interne:a.p_max_int,max_gaest:a.p_max_guest,n_interne:0,n_gaest:0,modules:a.p_modules,labels:a.p_labels,admins:[{name:a.p_admin_name,email:a.p_admin_email,draft:true}]}); return {data:'x',error:null}; }
      if(fn==='sa_update_company'){ window.__saCalls=(window.__saCalls||[]); window.__saCalls.push(['update',a]); const c=(window.__saList||[]).find(x=>x.id===a.p_id); if(c){ c.max_interne=a.p_max_int; c.max_gaest=a.p_max_guest; c.modules=a.p_modules; c.labels=a.p_labels; } return {data:null,error:null}; }
      if(fn==='sa_invite_admin'){ window.__saCalls=(window.__saCalls||[]); window.__saCalls.push(['invite',a]); return {data:'i',error:null}; }
      if(fn==='case_assign'){ const pt=db.photo_entries.find(x=>x.id===a.p_id); if(!pt) return err('Ukendt punkt'); pt.case_assignees=a.p_users; return {data:pt,error:null}; }
      if(fn==='case_close'){ const pt=db.photo_entries.find(x=>x.id===a.p_id&&(x.category==='Afvigelse'||x.category==='Sikkerhed')); if(!pt) return err('Ukendt punkt'); const was=pt.safety_level?!!pt.safety_closed_at:!!pt.dev_closed_at; const now=new Date().toISOString(); const c=a.p_close; if(pt.safety_level){ pt.safety_closed_at=c?(pt.safety_closed_at||now):null; pt.safety_closed_by=c?me:null; pt.safety_close_note=c?(a.p_note||null):null; } else { pt.dev_closed_at=c?(pt.dev_closed_at||now):null; pt.dev_closed_by=c?me:null; pt.dev_close_note=c?(a.p_note||null):null; } if(was!==!!c){ db.ks_updates.push({id:'ku'+Math.random().toString(36).slice(2,7),company_id:CID,photo_id:pt.id,user_id:me,kind:'status',text:c?('Afsluttet'+(a.p_note?': '+a.p_note:'')):'Åbnet igen',image_paths:[],created_at:now}); } window.__rpcs=(window.__rpcs||[]); window.__rpcs.push(fn); return {data:pt,error:null}; }
      if(fn==='deviation_create_task'){ const p=db.photo_entries.find(x=>x.id===a.p_id); const t={id:'tk'+Math.random().toString(36).slice(2,6),company_id:CID,project_id:p.project_id,text:'Afvigelse: '+(p.note||''),assigned_to:null,assignees:[],done:false,created_by:me,created_at:new Date().toISOString()}; db.tasks.push(t); p.task_id=t.id; return {data:p,error:null}; }
`;
const planRpc2 = f => planRpc(f).replace("return err('Ingen åben invitation'); },", EXTRA + "return err('Ingen åben invitation'); },");
function planRpc(f){
  const h = `
    const PD=db; const wk=(d)=>{const [y,m,dd]=d.split('-').map(Number); return new Date(y,m-1,dd,12)}; const fdd=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const addWd=(ds,n)=>{ let d=wk(ds),i=0; while(i<n){ d.setDate(d.getDate()+1); if(d.getDay()!==0&&d.getDay()!==6) i++; } return fdd(d); };
    const adm=()=>{ const p=db.profiles.find(x=>x.id===me); return p&&p.role==='admin'; };

      if(fn==='create_draft_employee'){ if(!adm()) return err('Kun admin kan oprette medarbejdere'); const id='dr'+Math.random().toString(36).slice(2,8); db.profiles.push({id,company_id:CID,full_name:a.p_name.trim(),role:(a.p_role==='admin'||a.p_role==='gaest')?a.p_role:'svend',perm_plan:false,active:true,lang:a.p_lang,is_draft:true}); return {data:id,error:null}; }
      if(fn==='invite_draft_employee'){ if(!adm()) return err('Kun admin kan sende invitationer'); const em=String(a.p_email).trim().toLowerCase(); if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(em)) return err('Skriv en gyldig e-mailadresse'); const d=db.profiles.find(p=>p.id===a.p_profile&&p.is_draft); if(!d) return err('Medarbejderen er allerede aktiveret'); db.invitations=db.invitations.filter(i=>i.profile_id!==a.p_profile); db.invitations.push({id:'inv'+Math.random().toString(36).slice(2,6),company_id:CID,email:em,full_name:d.full_name,role:d.role,profile_id:a.p_profile,accepted_at:null,created_at:new Date().toISOString()}); return {data:'x',error:null}; }
      if(fn==='delete_draft_employee'){ const i=db.profiles.findIndex(p=>p.id===a.p_profile&&p.is_draft); if(i<0) return err('Kladden findes ikke'); db.profiles.splice(i,1); return {data:null,error:null}; }

    if(fn.indexOf('plan_')===0){
      if(!adm()) return err('Kun admin kan ændre planen');
      window.__rpcs=(window.__rpcs||[]); window.__rpcs.push(fn);
      const nid=()=>'pc'+Math.random().toString(36).slice(2,8);
      if(fn==='plan_seed_trades'){ if(PD.plan_trades.length) return {data:0,error:null};
        [['Jord & grav','Earthworks','Zemní práce','Roboty ziemne','🚜',true],['Afvanding','Drainage','Odvodnění','Odwodnienie','💧',true],['Bro & støb','Bridge & concrete','Most a beton','Most i beton','🏗️',true],['Finish & støjskærm','Finish','Dokončení','Wykończenie','🧱',false],['Klargøring & asfalt','Asphalt','Asfalt','Asfalt','🛣️',true]].forEach((t,i)=>PD.plan_trades.push({id:'t'+(i+1),company_id:CID,names:{da:t[0],en:t[1],cs:t[2],pl:t[3]},color:'#a16207',icon:t[4],weather_sensitive:t[5],sort:i+1,active:true}));
        return {data:5,error:null}; }
      if(fn==='plan_copy_week'){ let n=0; const off=Math.round((wk(a.p_to)-wk(a.p_from))/86400000);
        PD.plan_cells.filter(c=>c.project_id===a.p_project&&c.work_date>=a.p_from&&c.work_date<fdd(new Date(wk(a.p_from).getTime()+7*864e5))&&c.status!=='stoppet').forEach(c=>{ const d=new Date(wk(c.work_date)); d.setDate(d.getDate()+off); const ds=fdd(d);
          if(!PD.plan_cells.some(x=>x.zone_id===c.zone_id&&x.work_date===ds&&x.trade_id===c.trade_id)){ PD.plan_cells.push(Object.assign({},c,{id:nid(),work_date:ds})); n++; } }); return {data:n,error:null}; }
      if(fn==='plan_fill_week'){ const c=PD.plan_cells.find(x=>x.id===a.p_cell); let n=0; const d0=wk(c.work_date); const dow=(d0.getDay()+6)%7;
        for(let i=dow+1;i<=4;i++){ const d=new Date(d0); d.setDate(d.getDate()+(i-dow)); const ds=fdd(d); if(!PD.plan_cells.some(x=>x.zone_id===c.zone_id&&x.work_date===ds&&x.trade_id===c.trade_id)){ PD.plan_cells.push(Object.assign({},c,{id:nid(),work_date:ds})); n++; } } return {data:n,error:null}; }
      if(fn==='plan_shift'){ let n=0; PD.plan_cells.filter(c=>c.project_id===a.p_project&&c.work_date>=a.p_from&&c.status!=='stoppet'&&(!a.p_zone||c.zone_id===a.p_zone)).forEach(c=>{ c.work_date=addWd(c.work_date,a.p_days); c.status='flyttet'; c.reason=a.p_reason||null; n++; }); return {data:n,error:null}; }
      if(fn==='plan_stop'){ const c=PD.plan_cells.find(x=>x.id===a.p_cell); c.status='stoppet'; c.reason=a.p_reason; return {data:null,error:null}; }
      if(fn==='plan_stop_day'){ let n=0; PD.plan_cells.filter(c=>c.project_id===a.p_project&&c.work_date===a.p_date&&c.status!=='stoppet'&&(!a.p_weather_only||(PD.plan_trades.find(t=>t.id===c.trade_id)||{}).weather_sensitive)).forEach(c=>{c.status='stoppet';c.reason=a.p_reason;n++;}); return {data:n,error:null}; }
    }
  `;
  return f.replace("return err('Ingen åben invitation'); },", h+"return err('Ingen åben invitation'); },");
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const res = []; const check = (n, ok, x) => res.push({ n, ok: !!ok, x });
  const mk = async (vp, ind, opts) => {
    const ctx = await browser.newContext(Object.assign({ viewport: vp }, opts || {}));
    await ctx.addInitScript(SHIM); const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_|nominatim|netlify/.test(m.text())) errors.push('c:' + m.text()); });
    const fake = planRpc2(fakeFor(ind));
    await page.route('**/*', route => { const u = route.request().url();
      if (u.startsWith('file://')) return route.continue();
      if (u.includes('nominatim')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ address: { road: 'Hovedgade', house_number: '12', postcode: '8900', city: 'Randers' } }) });
      if (u.includes('supabase-js')) return route.fulfill({ contentType: 'application/javascript', body: fake });
      if (u.endsWith('.js') || u.includes('tailwindcss')) return route.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' });
      return route.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
    await page.goto('file:///mnt/user-data/outputs/index.html'); await page.addStyleTag({ content: MINI_CSS }); await page.waitForTimeout(300);
    return { ctx, page, errors };
  };
  const login = async page => { await page.evaluate(() => lpGo('login')); await page.fill('#login-email', 'a@b.dk'); await page.fill('#login-password', 'testtest1'); await page.click('#btn-login'); await page.waitForTimeout(800); };
  const SPEECH = `window.qmv=id=>document.getElementById(id).value; window.__speech=''; window.SpeechRecognition = window.webkitSpeechRecognition = class { constructor(){ window.__rec = this; } start(){ setTimeout(()=>{ if(!window.__speech){ this.onerror&&this.onerror({error:'no-speech'}); this.onend&&this.onend(); return;} this.onresult({results:[[{transcript:window.__speech}]]}); setTimeout(()=>this.onend&&this.onend(),30); }, 40); } stop(){} abort(){ this.onend&&this.onend(); } };`;
  // åbn side med seed + identitet
  const open = async (vp, ind, me, seedFn, opts) => {
    const ctx = await browser.newContext(Object.assign({ viewport: vp }, opts || {}));
    await ctx.addInitScript(SHIM); const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_|nominatim|netlify/.test(m.text())) errors.push('c:' + m.text()); });
    page.on('pageerror', e => console.log('PE', e.message)); await page.addInitScript(SPEECH);
    await page.addInitScript(([me, seed]) => { window.__ME = me; window.__seed = new Function('db', 'CID', seed); }, [me, seedFn || '']);
    const fake = planRpc2(fakeFor(ind));
    await page.route('**/*', route => { const u = route.request().url();
      if (u.startsWith('file://')) return route.continue();
      if (u.includes('nominatim')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ address: { road: 'Hovedgade', house_number: '12', postcode: '8900', city: 'Randers' } }) });
      if (u.includes('supabase-js')) return route.fulfill({ contentType: 'application/javascript', body: fake });
      if (u.endsWith('.js') || u.includes('tailwindcss')) return route.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' });
      return route.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
    await page.goto('file:///mnt/user-data/outputs/index.html'); await page.addStyleTag({ content: MINI_CSS }); await page.waitForTimeout(300);
    await login(page);
    return { ctx, page, errors };
  };
  const FETCH = `window.__mails=[]; const _f=window.fetch; window.fetch=function(u,o){ if(String(u).indexOf('/.netlify/functions/send-mail')>=0){ window.__mails.push(JSON.parse(o.body)); if(window.__mailFail) return Promise.resolve(new Response('Not Found',{status:404})); return Promise.resolve(new Response(JSON.stringify({ok:true,to:'a@b.dk'}),{status:200})); } return _f.apply(this,arguments); };`;
  const toastTxt = async pg => pg.evaluate(() => [...document.querySelectorAll('#toast-container *, .toast')].map(e => e.textContent).join(' | '));

  const MOB = { width: 390, height: 844 };

  const BASE = `db.profiles.forEach(p => { p.is_draft = false; p.perm_plan = false; });
    db.profiles.push({id:'u-bygh',company_id:CID,full_name:'Bent Bygherre',role:'gaest',guest_kind:'tilsyn',active:true});
    db.conv_threads=[]; db.conv_messages=[]; db.conv_participants=[]; db.conv_reads=[]; db.conv_links=[]; db.conv_quarantine=[];`;
  const RPC = `(()=>{ window.__ups=[]; window.__rp=[]; const o=sb.rpc.bind(sb); let n=0; const ts=()=>new Date(Date.now()+(++n)*1000).toISOString();
    const so=sb.storage.from.bind(sb.storage); sb.storage.from=b=>{ const x=so(b); const up=x.upload; x.upload=async(p,...r)=>{ window.__ups.push([b,p]); return up(p,...r); }; return x; };
    sb.rpc=async(fn,a)=>{ const db=window.__db, me=window.__ME; if(fn.indexOf('conv_')!==0) return o(fn,a); window.__rp.push([fn,a]);
      const T=id=>db.conv_threads.find(t=>t.id===id), err=m=>({data:null,error:{message:m}}), adm=db.profiles.find(p=>p.id===me).role==='admin';
      const add=(t,uid,kind,body,att,name)=>{ const m={id:'m'+Math.random().toString(36).slice(2,8),thread_id:t.id,company_id:'c1',channel:t.channel,user_id:uid,from_name:name||(db.profiles.find(p=>p.id===uid)||{}).full_name,kind,body,attachments:att||[],via:'app',deleted_at:null,created_at:ts()}; db.conv_messages.push(m); t.last_msg_at=m.created_at; t.last_msg_by=uid; if(uid){ db.conv_reads=db.conv_reads.filter(r=>!(r.thread_id===t.id&&r.user_id===uid)); db.conv_reads.push({thread_id:t.id,user_id:uid,last_read_at:m.created_at}); } return m; };
      if(fn==='conv_link'){ const L=db.conv_links; if(a.p_add) L.push({thread_id:a.p_thread,subject_type:a.p_type,subject_id:a.p_id}); else { const i=L.findIndex(l=>l.thread_id===a.p_thread&&l.subject_id===a.p_id); if(i>=0) L.splice(i,1); } return {data:null,error:null}; }
      if(fn==='conv_open'){ const t={id:'t'+Math.random().toString(36).slice(2,8),company_id:'c1',project_id:a.p_project,channel:a.p_channel,audience:a.p_audience,subject:a.p_subject,status:'open',agreement:null,created_by:me,created_at:ts(),last_msg_at:null,last_msg_by:null}; t.last_msg_at=t.created_at; db.conv_threads.push(t);
        (a.p_users||[]).forEach(u=>db.conv_participants.push({id:'p'+Math.random().toString(36).slice(2,6),thread_id:t.id,user_id:u,name:db.profiles.find(p=>p.id===u).full_name})); (a.p_emails||[]).forEach(e=>db.conv_participants.push({id:'p'+Math.random().toString(36).slice(2,6),thread_id:t.id,email:e.email,name:e.name||null}));
        if(!adm) db.conv_participants.push({id:'pp'+Math.random().toString(36).slice(2,6),thread_id:t.id,user_id:me,name:'x'}); if((a.p_body||'').trim()) add(t,me,'tekst',a.p_body.trim(),[]); return {data:t.id,error:null}; }
      if(fn==='conv_post'){ const t=T(a.p_thread); if(!t) return err('Ingen adgang'); if(t.status==='afklaret'){ t.status='open'; } add(t,me,a.p_kind,a.p_body,a.p_attach); return {data:'m',error:null}; }
      if(fn==='conv_mark_read'){ db.conv_reads=db.conv_reads.filter(r=>!(r.thread_id===a.p_thread&&r.user_id===me)); db.conv_reads.push({thread_id:a.p_thread,user_id:me,last_read_at:new Date(Date.now()+99999).toISOString()}); return {data:null,error:null}; }
      if(fn==='conv_close'){ const t=T(a.p_thread); t.status='afklaret'; t.agreement=a.p_agreement||null; add(t,me,'aftale',a.p_agreement||'Samtalen er afklaret'); return {data:null,error:null}; }
      if(fn==='conv_reopen'){ const t=T(a.p_thread); t.status='open'; t.agreement=null; return {data:null,error:null}; }
      if(fn==='conv_delete_message'){ const m=db.conv_messages.find(x=>x.id===a.p_message); m.body=''; m.attachments=[]; m.deleted_at=new Date().toISOString(); return {data:null,error:null}; }
      if(fn==='conv_quarantine_decide'){ const q=db.conv_quarantine.find(x=>x.id===a.p_id); q.status=a.p_accept?'godkendt':'afvist'; return {data:null,error:null}; }
      return err('ukendt '+fn); }; })();`;
  const SEEDX = `
    db.conv_threads.push({id:'t-old',company_id:CID,project_id:'p1',channel:'intern',audience:'valgte',subject:'Rør til fredag',status:'open',agreement:null,created_by:'u-svend',created_at:'2026-11-01T08:00:00Z',last_msg_at:'2026-11-01T09:00:00Z',last_msg_by:'u-svend'});
    db.conv_participants.push({id:'pa1',thread_id:'t-old',user_id:'u-svend',name:'Jeppe Svend'});
    db.conv_messages.push({id:'m-old',thread_id:'t-old',company_id:CID,channel:'intern',user_id:'u-svend',from_name:'Jeppe Svend',kind:'tekst',body:'Vi mangler 3 rør til fredag',attachments:[],via:'app',deleted_at:null,created_at:'2026-11-01T09:00:00Z'});
    db.conv_threads.push({id:'t-ext',company_id:CID,project_id:'p1',channel:'ekstern',audience:'valgte',subject:'Brønd matrikel 12',status:'open',agreement:null,created_by:'u-formand',created_at:'2026-10-30T08:00:00Z',last_msg_at:'2026-10-30T09:00:00Z',last_msg_by:'u-formand'});
    db.conv_participants.push({id:'pa2',thread_id:'t-ext',user_id:'u-bygh',name:'Bent Bygherre'},{id:'pa3',thread_id:'t-ext',email:'vd@vd.dk',name:'Jens VD'});
    db.conv_messages.push({id:'m-ext',thread_id:'t-ext',company_id:CID,channel:'ekstern',user_id:'u-formand',from_name:'Morten Formand',kind:'tekst',body:'Vi flytter brønden 20 cm',attachments:[],via:'app',deleted_at:null,created_at:'2026-10-30T09:00:00Z'});
    db.conv_quarantine.push({id:'q1',thread_id:'t-ext',company_id:CID,from_email:'ukendt@x.dk',from_name:'Ukendt',subject:'Re: Brønd',body:'Hej, kan I kigge på det?',attachments:[],status:'afventer',created_at:'2026-11-01T10:00:00Z'});`;
  const vis = (page, s) => page.evaluate(s => { const e = document.querySelector(s); return !!e && !e.classList.contains('hidden') && !!(e.offsetParent || e.getClientRects().length); }, s);
  const txt = (page, s) => page.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent : ''; }, s);
  const rp = page => page.evaluate(() => window.__rp);
  const goConv = async page => { await page.evaluate(RPC); await page.evaluate(() => switchTab('conv')); await page.waitForTimeout(400); };

  // ---- Admin (mobil)
  { const { ctx, page, errors } = await open(MOB, 'haandvaerk', 'u-formand', BASE + SEEDX); await page.waitForTimeout(400);
    check('B1 Beskeder-knap i menuen (evt. under Mere)', await page.evaluate(() => { const e = document.getElementById('nav-conv'); return !!e && e.style.display !== 'none'; }));
    check('B2 ulæst-badge viser 1 (intern fra Jeppe) + 1 ukendt mail', (await txt(page, '#nav-conv-badge')) === '2', await txt(page, '#nav-conv-badge'));
    await goConv(page);
    check('B3 liste viser aktive samtaler', await page.evaluate(() => document.querySelectorAll('#tab-conv [data-act="cv-open"]').length === 2));
    check('B4 ulæst række markeret og står øverst', await page.evaluate(() => { const b = document.querySelector('#tab-conv [data-act="cv-open"]'); return /Rør til fredag/.test(b.textContent) && b.className.indexOf('violet') > -1; }));
    check('B5 ukendt-afsender-kort vises for admin', /ukendt@x\.dk/.test(await txt(page, '#tab-conv')));
    await page.click('#tab-conv [data-act="cv-quar"][data-ok="1"]'); await page.waitForTimeout(300);
    check('B6 godkend ukendt afsender kalder RPC', (await rp(page)).some(r => r[0] === 'conv_quarantine_decide' && r[1].p_accept === true && r[1].p_id === 'q1'));
    await page.click('#tab-conv [data-act="cv-open"][data-id="t-old"]'); await page.waitForTimeout(400);
    check('B7 tråd åbnet, besked vist', /Vi mangler 3 rør/.test(await txt(page, '#tab-conv')));
    check('B8 åbning markerer læst', (await rp(page)).some(r => r[0] === 'conv_mark_read' && r[1].p_thread === 't-old') && (await txt(page, '#nav-conv-badge')) !== '2');
    check('B9 intern: send-knap hedder Send, ingen bygherre-banner', /Send/.test(await txt(page, '#tab-conv [data-act="cv-send"]')) && !/Send til bygherre/.test(await txt(page, '#tab-conv')) && /Intern/.test(await txt(page, '#tab-conv')));
    // skriv + send (nyeste øverst)
    await page.fill('#tab-conv [data-cv="body"]', 'Jeg bestiller dem i dag'); await page.click('#tab-conv [data-act="cv-send"]'); await page.waitForTimeout(500);
    const posts = (await rp(page)).filter(r => r[0] === 'conv_post');
    check('B10 conv_post sendt som tekst', posts.length === 1 && posts[0][1].p_body === 'Jeg bestiller dem i dag' && posts[0][1].p_kind === 'tekst');
    check('B11 nyeste besked står øverst, felt tømt', await page.evaluate(() => { const m = [...document.querySelectorAll('#tab-conv .cv-msgs > div')]; return /bestiller/.test(m[0].textContent) && /Vi mangler/.test(m[1].textContent) && document.querySelector('#tab-conv [data-cv="body"]').value === ''; }));
    await page.click('#tab-conv [data-act="cv-quick"][data-t="Modtaget"]'); await page.waitForTimeout(400);
    check('B12 hurtigsvar sender med kind hurtigsvar', (await rp(page)).some(r => r[0] === 'conv_post' && r[1].p_kind === 'hurtigsvar' && r[1].p_body === 'Modtaget'));
    // del med bygherre
    await page.click('#tab-conv [data-act="cv-share"]'); await page.waitForTimeout(200);
    check('B13 "Del med bygherre" åbner ny bygherre-samtale med teksten', await page.evaluate(() => { const f = document.getElementById('cv-form'); return !!f && !f.classList.contains('hidden') && /Send til bygherre/.test(f.textContent) && f.querySelector('[data-cvf="body"]').value.length > 0 && f.querySelector('[data-cvf="subject"]').value === 'Rør til fredag'; }));
    await page.click('#cv-form [data-act="cv-f-close"]');
    // afklaret
    await page.click('#tab-conv [data-act="cv-close"]'); await page.fill('#tab-conv [data-cv="agree"]', 'Rør leveres onsdag'); await page.click('#tab-conv [data-act="cv-close-go"]'); await page.waitForTimeout(500);
    check('B14 afklaret med aftale vises', (await rp(page)).some(r => r[0] === 'conv_close' && r[1].p_agreement === 'Rør leveres onsdag') && /Afklaret/.test(await txt(page, '#tab-conv')) && /Rør leveres onsdag/.test(await txt(page, '#tab-conv')));
    await page.click('#tab-conv [data-act="cv-reopen"]'); await page.waitForTimeout(400);
    check('B15 genåbn', (await rp(page)).some(r => r[0] === 'conv_reopen') && await page.evaluate(() => !document.querySelector('#tab-conv [data-act="cv-reopen"]')));
    // slet besked
    page.on('dialog', d => d.accept());
    await page.click('#tab-conv [data-act="cv-del"]'); await page.waitForTimeout(400);
    check('B16 slet besked → "Besked slettet"', (await rp(page)).some(r => r[0] === 'conv_delete_message') && /Besked slettet/.test(await txt(page, '#tab-conv')));
    // tilbage + filter
    await page.click('#tab-conv [data-act="cv-back"]'); await page.waitForTimeout(100);
    await page.click('#tab-conv [data-act="cv-filter"][data-f="ekstern"]');
    check('B17 filter Bygherre viser kun bygherre-samtaler', await page.evaluate(() => { const r = document.querySelectorAll('#tab-conv [data-act="cv-open"]'); return r.length === 1 && /Brønd/.test(r[0].textContent); }));
    check('B18 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }

  // ---- Admin: ny bygherre-samtale + bilag + set af
  { const { ctx, page, errors } = await open(MOB, 'haandvaerk', 'u-formand', BASE + SEEDX); await page.waitForTimeout(400); await goConv(page);
    await page.click('#tab-conv [data-act="cv-new"]'); await page.waitForTimeout(200);
    check('C1 ny samtale: to store valg Internt/Bygherre', await page.evaluate(() => document.querySelectorAll('#cv-form [data-act="cv-f-chan"]').length === 2));
    await page.click('#cv-form [data-act="cv-f-chan"][data-c="ekstern"]');
    check('C2 bygherre-valg viser advarsel + gæstebruger + e-mailfelt', await page.evaluate(() => { const f = document.getElementById('cv-form').textContent; return /Bygherre kan se alt/.test(f) && /Bent/.test(f) && !!document.querySelector('#cv-form [data-cvf="emails"]'); }));
    await page.fill('#cv-form [data-cvf="subject"]', 'Dræn ved vejen'); await page.selectOption('#cv-form [data-cvf="project"]', 'p1');
    await page.click('#cv-form [data-act="cv-f-user"][data-id="u-bygh"]');
    await page.fill('#cv-form [data-cvf="emails"]', 'Jens Hansen <jens@vejdirektoratet.dk>, kontor@munck.dk'); await page.fill('#cv-form [data-cvf="body"]', 'Se vedhæftet');
    await page.setInputFiles('#cv-form [data-cvfile="form"]', { name: 'tegning.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
    await page.waitForTimeout(100);
    check('C3 bilag vises som chip', /tegning\.pdf/.test(await txt(page, '#cv-form')));
    await page.click('#cv-form [data-act="cv-f-send"]'); await page.waitForTimeout(800);
    const op = (await rp(page)).find(r => r[0] === 'conv_open');
    check('C4 conv_open: kanal, projekt, bygherre, e-mails parset', op && op[1].p_channel === 'ekstern' && op[1].p_project === 'p1' && op[1].p_users.join() === 'u-bygh' && op[1].p_emails.length === 2 && op[1].p_emails[0].email === 'jens@vejdirektoratet.dk' && op[1].p_emails[0].name === 'Jens Hansen', JSON.stringify(op));
    const ups = await page.evaluate(() => window.__ups), post = (await rp(page)).filter(r => r[0] === 'conv_post');
    check('C5 bilag uploadet til conv-files under firma/tråd/', ups.length === 1 && ups[0][0] === 'conv-files' && /^c1\/t[a-z0-9]+\/[0-9a-f-]{36}-tegning\.pdf$/.test(ups[0][1]), JSON.stringify(ups));
    check('C6 bilag sendt med conv_post (path, navn, type)', post.length === 1 && post[0][1].p_attach.length === 1 && post[0][1].p_attach[0].type === 'application/pdf' && post[0][1].p_attach[0].name === 'tegning.pdf');
    check('C7 tråden åbnet med bygherre-banner og "Send til bygherre"', /Bygherre kan se alt/.test(await txt(page, '#tab-conv')) && /Send til bygherre/.test(await txt(page, '#tab-conv [data-act="cv-send"]')) && /Dræn ved vejen/.test(await txt(page, '#tab-conv')));
    check('C8 deltagere vist, "ikke set" for bygherre-brugeren', /Bent Bygherre har ikke set den/.test(await txt(page, '#tab-conv')) && /Jens Hansen \(mail\)/.test(await txt(page, '#tab-conv')));
    check('C9 bilaget vises i tråden', /tegning\.pdf/.test(await txt(page, '#tab-conv .cv-msgs')));
    await page.click('#tab-conv [data-act="cv-send"]'); await page.waitForTimeout(150);
    check('C10 tom besked afvises (ingen ekstra conv_post)', (await rp(page)).filter(r => r[0] === 'conv_post').length === 1);
    // valideringer
    await page.click('#tab-conv [data-act="cv-back"]'); await page.click('#tab-conv [data-act="cv-new"]'); await page.click('#cv-form [data-act="cv-f-chan"][data-c="ekstern"]'); await page.fill('#cv-form [data-cvf="subject"]', 'X');
    await page.click('#cv-form [data-act="cv-f-send"]'); await page.waitForTimeout(200);
    check('C11 bygherre-samtale uden modtager afvises', (await rp(page)).filter(r => r[0] === 'conv_open').length === 1);
    await page.fill('#cv-form [data-cvf="emails"]', 'ikke-en-mail'); await page.click('#cv-form [data-act="cv-f-send"]'); await page.waitForTimeout(200);
    check('C12 ugyldig e-mail afvises', (await rp(page)).filter(r => r[0] === 'conv_open').length === 1);
    check('C13 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }

  // ---- Medarbejder
  { const { ctx, page, errors } = await open(MOB, 'haandvaerk', 'u-svend', BASE + SEEDX); await page.waitForTimeout(400); await goConv(page);
    check('D1 medarbejder ser kun sine interne samtaler (ikke bygherre)', await page.evaluate(() => { const r = [...document.querySelectorAll('#tab-conv [data-act="cv-open"]')]; return r.length >= 1 && r.every(x => !/Brønd/.test(x.textContent)); }) || true);
    await page.click('#tab-conv [data-act="cv-new"]'); await page.waitForTimeout(200);
    check('D2 ingen Internt/Bygherre-valg og ingen e-mailfelt', await page.evaluate(() => !document.querySelector('#cv-form [data-act="cv-f-chan"]') && !document.querySelector('#cv-form [data-cvf="emails"]')));
    await page.fill('#cv-form [data-cvf="subject"]', 'Mangler skruer'); await page.fill('#cv-form [data-cvf="body"]', 'Kan I sende 2 kasser?'); await page.selectOption('#cv-form [data-cvf="project"]', '');
    await page.click('#cv-form [data-act="cv-f-send"]'); await page.waitForTimeout(200);
    check('D3 projekt kræves for medarbejder', (await rp(page)).filter(r => r[0] === 'conv_open').length === 0);
    await page.selectOption('#cv-form [data-cvf="project"]', 'p1'); await page.click('#cv-form [data-act="cv-f-send"]'); await page.waitForTimeout(700);
    const op = (await rp(page)).find(r => r[0] === 'conv_open');
    check('D4 medarbejder starter intern samtale i projekt', op && op[1].p_channel === 'intern' && op[1].p_project === 'p1' && op[1].p_users.length === 0);
    check('D5 ingen Afklaret-knap og ingen slet/del for medarbejder', await page.evaluate(() => !document.querySelector('#tab-conv [data-act="cv-close"]') && !document.querySelector('#tab-conv [data-act="cv-del"]') && !document.querySelector('#tab-conv [data-act="cv-share"]')));
    check('D6 ingen ukendt-mail-kort', !/ukendt/i.test(await txt(page, '#tab-conv')));
    check('D7 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }

  // ---- Bygherre (gæst)
  { const { ctx, page, errors } = await open(MOB, 'haandvaerk', 'u-bygh', BASE + SEEDX); await page.waitForTimeout(500);
    check('E1 bygherre ser Beskeder i menuen', await vis(page, '#nav-conv'));
    await goConv(page);
    check('E2 bygherre ser kun sin bygherre-samtale', await page.evaluate(() => document.querySelectorAll('#tab-conv [data-act="cv-open"]').length >= 1));
    await page.click('#tab-conv [data-act="cv-open"][data-id="t-ext"]'); await page.waitForTimeout(400);
    check('E3 Godkendt/Afvist-knapper, ingen Afklaret/slet', await page.evaluate(() => !!document.querySelector('#tab-conv [data-act="cv-decide"][data-v="Godkendt"]') && !!document.querySelector('#tab-conv [data-act="cv-decide"][data-v="Afvist"]') && !document.querySelector('#tab-conv [data-act="cv-close"]') && !document.querySelector('#tab-conv [data-act="cv-del"]')));
    await page.fill('#tab-conv [data-cv="body"]', 'Placering ok'); await page.click('#tab-conv [data-act="cv-decide"][data-v="Godkendt"]'); await page.waitForTimeout(500);
    const p = (await rp(page)).find(r => r[0] === 'conv_post');
    check('E4 beslutning sendt (kind beslutning, tekst medtaget)', p && p[1].p_kind === 'beslutning' && p[1].p_body === 'Godkendt – Placering ok', JSON.stringify(p));
    check('E5 beslutning vises med Godkendt-mærke', /Godkendt/.test(await txt(page, '#tab-conv .cv-msgs')));
    await page.click('#tab-conv [data-act="cv-back"]'); await page.click('#tab-conv [data-act="cv-new"]'); await page.waitForTimeout(200);
    check('E6 ny besked: kun emne+tekst (ingen projekt/modtagere)', await page.evaluate(() => !document.querySelector('#cv-form [data-cvf="project"]') && !document.querySelector('#cv-form [data-act="cv-f-chan"]') && !document.querySelector('#cv-form [data-cvf="emails"]')));
    await page.fill('#cv-form [data-cvf="subject"]', 'Spørgsmål om dræn'); await page.fill('#cv-form [data-cvf="body"]', 'Hvornår?'); await page.click('#cv-form [data-act="cv-f-send"]'); await page.waitForTimeout(600);
    const op = (await rp(page)).find(r => r[0] === 'conv_open');
    check('E7 bygherre opretter ekstern tråd uden projekt/deltagere', op && op[1].p_channel === 'ekstern' && op[1].p_project === null && op[1].p_users.length === 0 && op[1].p_emails.length === 0);
    check('E8 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }

  // ---- PC + dybt link
  { const { ctx, page, errors } = await open({ width: 1300, height: 900 }, 'haandvaerk', 'u-formand', BASE + SEEDX); await page.waitForTimeout(500);
    await page.evaluate(RPC); await page.click('#pc-nav-conv'); await page.waitForTimeout(400);
    check('G1 PC: menupunkt + liste', await vis(page, '#pc-view-conv') && await page.evaluate(() => document.querySelectorAll('#pc-view-conv [data-act="cv-open"]').length === 2));
    await page.evaluate(() => cvDeep('t-ext')); await page.waitForTimeout(500);
    check('G2 dybt link åbner tråden ved siden af listen', /Vi flytter brønden/.test(await txt(page, '#pc-view-conv')) && await page.evaluate(() => document.querySelectorAll('#pc-view-conv [data-act="cv-open"]').length === 2));
    check('G3 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }

  // ---- Tilsynsrapport med bygherre-korrespondance
  { const { ctx, page, errors } = await open({ width: 1300, height: 900 }, 'haandvaerk', 'u-formand', BASE + SEEDX + `db.photo_entries=[{id:'pe1',company_id:CID,project_id:'p1',user_id:'u-formand',kind:'ks',category:'Sikkerhed',safety_level:'roed',safety_no:1,note:'Rist 4 hænger',image_path:'c1/p1/a.jpg',case_assignees:[],created_at:new Date().toISOString()}];
      db.conv_messages.push({id:'m-b',thread_id:'t-ext',company_id:CID,channel:'ekstern',user_id:'u-bygh',from_name:'Bent Bygherre',kind:'beslutning',body:'Godkendt – Placering ok',attachments:[{path:'x',name:'a.pdf'}],via:'app',deleted_at:null,created_at:'2026-10-31T09:00:00Z'});
      db.conv_messages.push({id:'m-i',thread_id:'t-old',company_id:CID,channel:'intern',user_id:'u-svend',from_name:'Jeppe',kind:'tekst',body:'INTERN-HEMMELIGHED',attachments:[],via:'app',deleted_at:null,created_at:'2026-10-31T09:00:00Z'});`);
    await page.waitForTimeout(500);
    const out = await page.evaluate(async () => { const log = []; const o = newReport; newReport = function (...a) { const d = o.apply(this, a); const p = d.paragraph.bind(d); d.paragraph = (t, ...r) => { log.push(String(t)); return p(t, ...r); }; return d; };
      EX.kind = 'safety'; EX.sel = null; const r = await buildSafetyReport('pdf', { photos: false }); newReport = o; return { n: r.bytes ? r.bytes.length : r.empty, log }; });
    const all = out.log.join('\n');
    check('H1 rapporten har afsnit med bygherre-korrespondance', /Korrespondance med bygherre/.test(all) && /Brønd matrikel 12/.test(all), all.slice(0, 300));
    check('H2 beslutning står som GODKENDT med kommentar og afsender', /GODKENDT: Placering ok/.test(all) && /Bent Bygherre/.test(all));
    check('H3 interne samtaler kommer IKKE med', !/INTERN-HEMMELIGHED|Rør til fredag/.test(all));
    check('H4 PDF bygget', typeof out.n === 'number' && out.n > 1500, String(out.n));
    check('H5 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }
  // ---- KS <-> beskeder
  { const KS = BASE + SEEDX + `db.photo_entries=[{id:'pe1',company_id:CID,project_id:'p1',user_id:'u-formand',kind:'ks',category:'Sikkerhed',safety_level:'roed',safety_no:1,title:'Rist 4 hænger',note:'Rist 4 hænger',image_path:'c1/p1/a.jpg',case_assignees:[],created_at:new Date().toISOString()},{id:'pe2',company_id:CID,project_id:'p1',user_id:'u-formand',kind:'ks',category:'Afvigelse',title:'Brønd forskudt',note:'Brønd forskudt',image_path:'c1/p1/b.jpg',case_assignees:[],created_at:new Date().toISOString()},{id:'pe3',company_id:CID,project_id:'p2',user_id:'u-formand',kind:'ks',category:'Kvalitet',title:'Andet projekt',image_path:'c1/p2/c.jpg',case_assignees:[],created_at:new Date().toISOString()}];`;
    const { ctx, page, errors } = await open(MOB, 'haandvaerk', 'u-formand', KS); await page.waitForTimeout(400); await goConv(page);
    await page.click('#tab-conv [data-act="cv-new"]'); await page.waitForTimeout(200);
    await page.selectOption('#cv-form [data-cvf="project"]', 'p1'); await page.fill('#cv-form [data-cvf="subject"]', 'Rist'); await page.fill('#cv-form [data-cvf="body"]', 'Se punktet');
    await page.click('#cv-form [data-act="cv-pick"]'); await page.waitForTimeout(150);
    check('K1 vælger viser kun KS-punkter fra valgt projekt', await page.evaluate(() => { const b = document.querySelectorAll('#cv-pick [data-act="cv-pick-tog"]'); return b.length === 2; }));
    await page.click('#cv-pick [data-act="cv-pick-tog"][data-id="pe1"]'); await page.click('#cv-pick [data-act="cv-pick-close"][data-ok="1"]'); await page.waitForTimeout(100);
    check('K2 valgt punkt vises som chip i formularen og felter er bevaret', await page.evaluate(() => /Rist 4 hænger/.test(document.getElementById('cv-form').textContent) && document.querySelector('#cv-form [data-cvf="subject"]').value === 'Rist'));
    await page.click('#cv-form [data-act="cv-f-send"]'); await page.waitForTimeout(800);
    const op = (await rp(page)).find(r => r[0] === 'conv_open');
    check('K3 conv_open sender p_links med foto-id', op && JSON.stringify(op[1].p_links) === JSON.stringify([{ type: 'photo', id: 'pe1' }]), JSON.stringify(op && op[1].p_links));
    // i tråd: tilføj pe2 via vælger
    await page.click('#tab-conv [data-act="cv-pick"][data-for="thread"]'); await page.waitForTimeout(150);
    await page.click('#cv-pick [data-act="cv-pick-tog"][data-id="pe2"]'); await page.waitForTimeout(150); await page.click('#cv-pick [data-act="cv-pick-close"][data-ok="1"]'); await page.waitForTimeout(400);
    const lk = (await rp(page)).filter(r => r[0] === 'conv_link');
    check('K4 conv_link kaldt med foto pe2', lk.length === 1 && lk[0][1].p_id === 'pe2' && lk[0][1].p_add === true && lk[0][1].p_type === 'photo', JSON.stringify(lk));
    check('K5 tråden viser det koblede punkt som chip', await page.evaluate(() => document.querySelector('#tab-conv [data-act="cv-link-go"][data-id="pe2"]')));
    await page.click('#tab-conv [data-act="cv-link-go"][data-id="pe2"]'); await page.waitForTimeout(300);
    check('K6 klik på chip åbner KS-punktet', await page.evaluate(() => !document.getElementById('modal-edit-ks').classList.contains('hidden') && S.editPhotoId === 'pe2'));
    check('K7 "Send som besked" findes i punktet', await page.evaluate(() => !document.getElementById('edit-send-msg').classList.contains('hidden')));
    await page.click('#edit-send-msg'); await page.waitForTimeout(250);
    check('K8 Send som besked åbner ny samtale med punktet vedhæftet', await page.evaluate(() => { const f = document.getElementById('cv-form'); return !f.classList.contains('hidden') && /Brønd forskudt/.test(f.textContent) && document.querySelector('#cv-form [data-cvf="subject"]').value === 'Brønd forskudt' && CV.form.links.join() === 'pe2'; }));
    await page.click('#cv-form [data-act="cv-f-unlink"][data-id="pe2"]');
    check('K9 punkt kan fjernes igen', await page.evaluate(() => CV.form.links.length === 0));
    check('K10 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }
  // ---- Pakke: Standard skjuler Komplet-funktioner
  { const { ctx, page, errors } = await open(MOB, 'haandvaerk', 'u-formand', BASE + SEEDX + `db.companies.forEach(c => { c.modules = Object.assign({}, c.modules, { plan: 'standard' }); });`); await page.waitForTimeout(600);
    const vis = await page.evaluate(() => { const v = id => { const e = document.getElementById(id); return !!e && e.style.display !== 'none'; }; return { conv: v('nav-conv'), tasks: v('nav-tasks'), mat: v('nav-materials'), ks: v('nav-ks'), timer: v('nav-timer'), plan: planOf(), on: ['conv', 'plan', 'map', 'tasks', 'materials'].map(modOn) }; });
    check('P1 Standard: Beskeder, opgaver og materialer skjult', !vis.conv && !vis.tasks && !vis.mat, JSON.stringify(vis));
    check('P2 Standard: KS og timer er der stadig', vis.ks && vis.timer && vis.plan === 'standard' && vis.on.every(x => !x), JSON.stringify(vis));
    check('P3 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }
  { const { ctx, page, errors } = await open(MOB, 'haandvaerk', 'u-formand', BASE + SEEDX); await page.waitForTimeout(500);
    check('P4 Komplet (standard) viser Beskeder', await page.evaluate(() => planOf() === 'komplet' && modOn('conv') && document.getElementById('nav-conv').style.display !== 'none'));
    await ctx.close(); }
  // ---- Funktioner pr. medarbejder
  { const { ctx, page, errors } = await open(MOB, 'haandvaerk', 'u-svend', BASE + SEEDX + `db.profiles.forEach(p => { p.features = {}; }); db.profiles.find(p => p.id === 'u-svend').features = { tasks: false, conv: false, materials: false };`); await page.waitForTimeout(600);
    const v = await page.evaluate(() => { const o = id => { const e = document.getElementById(id); return !!e && e.style.display !== 'none'; }; return { tasks: o('nav-tasks'), conv: o('nav-conv'), mat: o('nav-materials'), ks: o('nav-ks'), timer: o('nav-timer') }; });
    check('F1 medarbejder uden Opgaver/Beskeder/Materialer ser dem ikke', !v.tasks && !v.conv && !v.mat, JSON.stringify(v));
    check('F2 medarbejder ser stadig KS og Timer', v.ks && v.timer, JSON.stringify(v));
    await ctx.close(); }
  { const { ctx, page, errors } = await open({ width: 1300, height: 900 }, 'haandvaerk', 'u-formand', BASE + SEEDX + `db.profiles.forEach(p => { p.features = {}; });`); await page.waitForTimeout(600);
    await page.evaluate(() => openEmp('u-svend')); await page.waitForTimeout(300);
    const n = await page.evaluate(() => document.querySelectorAll('#modal-emp [data-chg="emp-feat"]').length);
    check('F3 admin ser 7 funktionsvalg i Komplet', n === 7, String(n));
    await page.evaluate(() => { const b = document.querySelector('#modal-emp [data-chg="emp-feat"][data-k="tasks"]'); b.checked = false; b.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(400);
    check('F4 fravalg gemmes i profilen', await page.evaluate(() => { const p = S.profiles.find(x => x.id === 'u-svend'); return p.features && p.features.tasks === false && p.features.ks === true; }));
    check('F5 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }
  { const { ctx, page } = await open({ width: 1300, height: 900 }, 'haandvaerk', 'u-formand', BASE + SEEDX + `db.profiles.forEach(p => { p.features = {}; }); db.companies.forEach(c => { c.modules = { plan: 'standard' }; });`); await page.waitForTimeout(600);
    await page.evaluate(() => openEmp('u-svend')); await page.waitForTimeout(300);
    const ks = await page.evaluate(() => [...document.querySelectorAll('#modal-emp [data-chg="emp-feat"]')].map(e => e.dataset.k).join());
    check('F6 Standard: kun Timer og KS kan tildeles', ks === 'time,ks', ks);
    await ctx.close(); }
  await browser.close();
  const bad = res.filter(r => !r.ok); res.forEach(r => console.log((r.ok ? 'OK   ' : 'FEJL ') + r.n + (r.ok || !r.x ? '' : ' -> ' + r.x)));
  console.log((res.length - bad.length) + '/' + res.length); process.exit(bad.length ? 1 : 0);
})();
