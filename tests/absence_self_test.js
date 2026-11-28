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
  const BASE = `db.profiles.forEach(p => { p.is_draft = false; p.perm_plan = false; }); db.time_entries=[]; db.absences=[]; db.week_approvals=[];`;
  const RPC = `(()=>{ const o=sb.rpc.bind(sb); sb.rpc=async(fn,a)=>{ const db=window.__db, me=(window.__ME);
    if(fn==='absence_add_self'){ let n=0; let d=new Date(a.p_from+'T00:00:00'); const to=new Date(a.p_to+'T00:00:00');
      const f=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
      for(;d<=to;d.setDate(d.getDate()+1)){ const dow=d.getDay(); if((dow>0&&dow<6)||a.p_from===a.p_to){ db.absences=db.absences.filter(x=>!(x.user_id===me&&x.work_date===f(d))); db.absences.push({id:'ab'+Math.random().toString(36).slice(2,8),company_id:db.companies[0].id,user_id:me,work_date:f(d),kind:a.p_kind,hours:a.p_hours,note:a.p_note}); n++; } }
      return {data:n,error:null}; }
    if(fn==='absence_delete_self'){ const b=db.absences.length; db.absences=db.absences.filter(x=>!(a.p_ids.includes(x.id)&&x.user_id===me)); return {data:b-db.absences.length,error:null}; }
    return o(fn,a); }; })();`;
  const vis = (page, s) => page.evaluate(s => { const e = document.querySelector(s); return !!e && !e.classList.contains('hidden') && !!(e.offsetParent || e.getClientRects().length); }, s);
  { const { ctx, page, errors } = await open(MOB, 'haandvaerk', 'u-svend', BASE); await page.waitForTimeout(400);
    await page.evaluate(RPC);
    await page.evaluate(() => openTimerModal()); await page.waitForTimeout(200);
    check('F1 stor fraværsknap vises i timevinduet', await vis(page, '#btn-abs-open'));
    check('F2 fraværspanel skjult fra start', !(await vis(page, '#timer-abs')));
    await page.click('#btn-abs-open'); await page.waitForTimeout(100);
    check('F3 fraværspanel vises, tidsfelter skjult', (await vis(page, '#timer-abs')) && !(await vis(page, '#timer-fields')) && !(await vis(page, '#timer-btns')));
    check('F4 fem typer', await page.evaluate(() => document.querySelectorAll('#tabs-kinds button').length === 5));
    await page.click('#tabs-kinds button[data-k="ferie"]');
    await page.evaluate(() => { const t = document.getElementById('tabs-to'); const d = parseDate(document.getElementById('timer-date-input').value); t.value = fmtDate(addDays(d, 3)); });
    await page.click('[data-act="tabs-save"]'); await page.waitForTimeout(400);
    const rows = await page.evaluate(() => window.__db.absences.map(a => [a.kind, a.work_date, a.hours]));
    check('F5 ferie gemt, hel dag (timer = tom)', rows.length >= 1 && rows.every(r => r[0] === 'ferie' && r[2] == null), JSON.stringify(rows));
    check('F6 vinduet lukket efter gem', !(await vis(page, '#modal-timer')));
    await page.evaluate(() => openTimerModal()); await page.waitForTimeout(200);
    const have = await page.evaluate(() => document.getElementById('timer-abs-have-txt').textContent);
    const shown = await vis(page, '#timer-abs-have');
    check('F7 genåbnet dag viser "Ferie · hel dag"', shown && /Ferie/.test(have) && /hel dag/.test(have), have);
    page.on('dialog', d => d.accept());
    await page.click('[data-act="tabs-del"]'); await page.waitForTimeout(300);
    check('F8 fravær kan slettes igen', !(await vis(page, '#timer-abs-have')) && !(await page.evaluate(() => window.__db.absences.some(a => a.work_date === document.getElementById('timer-date-input').value))));
    // delvis dag + tilbage-knap
    await page.click('#btn-abs-open'); await page.evaluate(() => { document.querySelector('#timer-abs details').open = true; }); await page.fill('#tabs-hours', '4'); await page.click('#tabs-kinds button[data-k="syg"]'); await page.click('[data-act="tabs-save"]'); await page.waitForTimeout(300);
    const r2 = await page.evaluate(() => window.__db.absences.map(a => [a.kind, Number(a.hours)]));
    check('F9 delvis dag: Syg 4 t', r2.some(x => x[0] === 'syg' && x[1] === 4), JSON.stringify(r2));
    await page.evaluate(() => openTimerModal()); await page.waitForTimeout(100); await page.click('#btn-abs-open'); await page.click('[data-act="tabs-close"]'); await page.waitForTimeout(100);
    check('F10 "Tilbage til timer" viser tidsfelter igen', (await vis(page, '#timer-fields')) && (await vis(page, '#btn-save-timer')) && !(await vis(page, '#timer-abs')));
    // almindelig timeregistrering virker stadig
    await page.evaluate(() => { document.getElementById('timer-abs-have') && 0; });
    await page.evaluate(() => saveTimerEntry(document.getElementById('btn-save-timer'))); await page.waitForTimeout(400);
    check('F11 almindelig timeregistrering virker stadig', await page.evaluate(() => window.__db.time_entries.length === 1));
    check('F12 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }
  await browser.close();
  const bad = res.filter(r => !r.ok); res.forEach(r => console.log((r.ok ? 'OK   ' : 'FEJL ') + r.n + (r.ok || !r.x ? '' : ' -> ' + r.x)));
  console.log((res.length - bad.length) + '/' + res.length); process.exit(bad.length ? 1 : 0);
})();
