const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const MINI_CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}}';
const FAKE = `
(function(){
  const day=86400000, ago=d=>new Date(Date.now()-d*day).toISOString();
  const db={
    companies:[
      {id:'c-munck',name:'Munck Havne og Anlæg',industry:'haandvaerk',max_interne:25,max_gaest:10,n_interne:22,n_gaest:1,last_active:ago(0),trial_ends_at:null,modules:{},labels:{},created_at:ago(60)},
      {id:'c-boevs',name:'Bøvs',industry:'butik',max_interne:25,max_gaest:10,n_interne:3,n_gaest:0,last_active:ago(20),trial_ends_at:null,modules:{},labels:{},created_at:ago(40)}],
    profiles:[{id:'u-sa',company_id:null,full_name:'Morten',role:'admin',active:true,is_superadmin:true,is_draft:false}],
    crm_accounts:[
      {id:'a-munck',company_id:'c-munck',name:'Munck Havne og Anlæg',stage:'aktiv',segment:null,cvr:null,next_followup:null,created_at:ago(60)},
      {id:'a-boevs',company_id:'c-boevs',name:'Bøvs',stage:'aktiv',segment:'butik',cvr:null,next_followup:null,created_at:ago(40)}],
    crm_contacts:[{id:'k1',account_id:'a-munck',name:'Miguel',email:'mios@munck.dk',phone:null,title:null,created_at:ago(50)}],
    crm_events:[], crm_appointments:[], meetings:[], meeting_invitees:[], absences:[], plan_cells:[], plan_zones:[], plan_trades:[], plan_crews:[], mail_threads:[], mail_messages:[], app_settings:[], audit:[]
  };
  const handlers=[]; window.__db=db; window.__handlers=handlers; window.__calls=[]; window.__sends=[];
  function qb(table){
    const st={table,filters:[],op:'select',row:null,single:false,maybe:false};
    const api={ select(){return api;}, eq(c,v){st.filters.push(r=>r[c]===v);return api;}, gte(c,v){st.filters.push(r=>String(r[c])>=String(v));return api;}, lt(c,v){st.filters.push(r=>String(r[c])<String(v));return api;}, neq(c,v){st.filters.push(r=>r[c]!==v);return api;}, order(){return api;}, limit(){return api;},
      ilike(c,v){const n=String(v).split('%').join('').split(String.fromCharCode(92)).join('').toLowerCase();st.filters.push(r=>String(r[c]||'').toLowerCase().includes(n));return api;}, in(c,v){st.filters.push(r=>v.includes(r[c]));return api;}, single(){st.single=true;return api;}, maybeSingle(){st.maybe=true;return api;},
      insert(r){st.op='insert';st.row=r;return api;}, update(r){st.op='update';st.row=r;return api;}, delete(){st.op='delete';return api;},
      then(res,rej){ try{res(run());}catch(e){rej&&rej(e);} } };
    function run(){
      window.__calls.push(st.op+':'+table); const tbl=db[table]; if(!tbl) return {data:null,error:{message:'ukendt tabel '+table}}; let data; const match=r=>st.filters.every(f=>f(r));
      if(st.op==='select') data=tbl.filter(match).map(r=>Object.assign({},r));
      else if(st.op==='insert'){ const rows=[].concat(st.row).map(r=>Object.assign({id:table+Math.random().toString(36).slice(2,8),created_at:new Date().toISOString()},r)); 
        if(table==='crm_contacts'&&rows.some(r=>r.email&&tbl.some(x=>x.account_id===r.account_id&&x.email===r.email))) return {data:null,error:{message:'duplicate key value violates unique constraint'}};
        if(table==='crm_events'&&rows.some(r=>r.kind!=='note')) return {data:null,error:{message:'new row violates row-level security policy'}};
        if(table==='meetings') rows.forEach(r=>{ r.created_by='u-sa'; }); rows.forEach(r=>tbl.push(r)); data=rows; }
      else if(st.op==='update'){ data=tbl.filter(match); data.forEach(r=>{ if(table==='crm_accounts'&&st.row.stage&&st.row.stage!==r.stage) db.crm_events.push({id:'e'+Math.random().toString(36).slice(2,6),account_id:r.id,kind:'stage',text:'Fase: '+r.stage+' → '+st.row.stage,created_at:new Date().toISOString()}); Object.assign(r,st.row); }); }
      else if(st.op==='delete'){ const del=tbl.filter(match); del.forEach(r=>tbl.splice(tbl.indexOf(r),1)); data=del; }
      if(st.single||st.maybe) return {data:data[0]||null,error:(st.single&&!data[0])?{message:'no row'}:null};
      return {data,error:null};
    }
    return api;
  }
  let authCb=null; const session={user:{id:'u-sa',email:'morten@unisjak.dk',user_metadata:{}},access_token:'tok'};
  const overview=()=>db.crm_accounts.map(a=>{ const c=db.companies.find(x=>x.id===a.company_id)||{}; const k=db.crm_contacts.find(x=>x.account_id===a.id);
    return {id:a.id,company_id:a.company_id,name:a.name,stage:a.stage,segment:a.segment,cvr:a.cvr,next_followup:a.next_followup,industry:c.industry,trial_ends_at:c.trial_ends_at||null,n_interne:c.n_interne||0,max_interne:c.max_interne||0,n_gaest:c.n_gaest||0,max_gaest:c.max_gaest||0,last_active:c.last_active||null,active_7d:0,unread:db.mail_threads.filter(t=>t.account_id===a.id&&t.unread).length,contact_name:k&&k.name,contact_email:k&&k.email,created_at:a.created_at}; });
  window.supabase={createClient(){ return {
    from:qb,
    rpc:async(fn,a)=>{ window.__calls.push('rpc:'+fn);
      if(fn==='sa_overview') return {data:{customers:[{id:'c-munck',name:'Munck Havne og Anlæg',stage:'aktiv',users:22,ks_7d:5,time_7d:12,mrr:249+89*21},{id:'c-boevs',name:'Bøvs',stage:'aktiv',users:3,ks_7d:0,time_7d:0,mrr:249+89*2}],mail:{delivered:8,bounced:1},users_total:25,ks_total:77,time_total:400},error:null};
      if(fn==='sa_set_setting'){ window.__setCalls=(window.__setCalls||[]); window.__setCalls.push(a); const i=db.app_settings.findIndex(x=>x.key===a.p_key); const row={key:a.p_key,value:a.p_value}; if(i>=0) db.app_settings[i]=row; else db.app_settings.push(row); db.audit.push({id:db.audit.length+1,at:new Date().toISOString(),action:'indstilling',target:a.p_key,detail:a.p_value,who:'Morten'}); return {data:null,error:null}; }
      if(fn==='sa_audit_add'){ db.audit.push({id:db.audit.length+1,at:new Date().toISOString(),action:a.p_action,target:a.p_target,detail:a.p_detail,who:'Morten'}); return {data:null,error:null}; }
      if(fn==='sa_audit') return {data:db.audit.slice().reverse(),error:null};
      if(fn==='meeting_people') return {data:[{id:'u-sa',name:'Morten',guest:false},{id:'u2',name:'Svend Hansen',guest:false},{id:'u3',name:'Bygherre Bo',guest:true}],error:null};
      if(fn==='calendar_link') return {data:'ab'.repeat(32),error:null};
      if(fn==='calendar_link_reset') return {data:'cd'.repeat(32),error:null};
      if(fn==='sa_refresh_health') return {data:new Date().toISOString(),error:null};
      const withR=()=>overview().map(r=>{ const la=r.last_active?new Date(r.last_active).getTime():null, age=Date.now()-new Date(r.created_at).getTime(), sn=(db.crm_accounts.find(x=>x.id===r.id)||{}).snoozed_until, snoozed=sn&&sn>=new Date().toISOString().slice(0,10); const rs=[];
        if(r.unread>0) rs.push('mail');
        if(r.next_followup&&r.next_followup<=new Date().toISOString().slice(0,10)&&!snoozed) rs.push('opf');
        if(['aktiv','proeve'].includes(r.stage)&&r.company_id&&age>3*day&&(!la||Date.now()-la>14*day)&&!snoozed) rs.push('inaktiv');
        if(r.max_interne>0&&r.n_interne*5>=r.max_interne*4&&!snoozed) rs.push('loft');
        const health=!r.company_id?null:(la&&Date.now()-la<7*day?'groen':(la&&Date.now()-la<14*day?'gul':'roed'));
        return Object.assign({},r,{reasons:rs,health}); });
      if(fn==='sa_crm_page'){ window.__pageCalls=(window.__pageCalls||[]); window.__pageCalls.push(a); let rows=withR(); const q=(a.p_q||'').toLowerCase();
        if(a.p_ids) rows=rows.filter(r=>a.p_ids.includes(r.id)); if(a.p_stage) rows=rows.filter(r=>r.stage===a.p_stage); if(a.p_health) rows=rows.filter(r=>r.health===a.p_health);
        if(a.p_filter==='handling') rows=rows.filter(r=>r.reasons.length); if(q) rows=rows.filter(r=>(r.name||'').toLowerCase().includes(q)||(r.cvr||'').includes(q)||(r.contact_email||'').toLowerCase().includes(q)||(r.contact_name||'').toLowerCase().includes(q));
        rows.sort((x,y)=>y.reasons.length-x.reasons.length||String(x.name).localeCompare(String(y.name),'da')); const tot=rows.length; rows=rows.slice(a.p_offset||0,(a.p_offset||0)+(a.p_limit||50)).map(r=>Object.assign({},r,{total:tot})); return {data:rows,error:null}; }
      if(fn==='sa_crm_counts'){ const rows=withR(), st={}; rows.forEach(r=>st[r.stage]=(st[r.stage]||0)+1); const hl={}; rows.forEach(r=>{ if(r.health) hl[r.health]=(hl[r.health]||0)+1; });
        return {data:{total:rows.length,stages:st,health:hl,new_30d:1,active:hl.groen||0,at_risk:hl.roed||0,churned_30d:0},error:null}; }
      if(fn==='sa_company_one'){ const c=db.companies.find(x=>x.id===a.p_id); return {data:c?[Object.assign({},c,{admins:[{name:'Admin',email:'a@x.dk',draft:false}]})]:[],error:null}; }
      if(fn==='sa_list_companies') return {data:db.companies.map(c=>Object.assign({},c,{admins:[{name:'Admin',email:'a@x.dk',draft:false}]})),error:null};
      if(fn==='sa_company_activity') return {data:{projects:3,time_7d:12,time_30d:40,ks_7d:5,ks_30d:20,ks_total:77,tasks_30d:4,users_active_30d:9,first_activity:new Date(Date.now()-50*day).toISOString()},error:null};
      if(fn==='sa_create_company'){ const id='c-'+Math.random().toString(36).slice(2,6); db.companies.push({id,name:a.p_name,industry:a.p_industry,max_interne:a.p_max_int,max_gaest:a.p_max_guest,n_interne:0,n_gaest:0,modules:a.p_modules,labels:a.p_labels,created_at:new Date().toISOString()}); db.crm_accounts.push({id:'auto-'+id,company_id:id,name:a.p_name,stage:'proeve',created_at:new Date().toISOString()}); window.__created=a; return {data:id,error:null}; }
      if(fn==='sa_get_allowances'){ const c=db.companies.find(x=>x.id===a.p_id); return {data:(c&&c.allowance_types)||[],error:null}; }
      if(fn==='sa_set_allowances'){ const c=db.companies.find(x=>x.id===a.p_id); const P={diaet:{key:'diaet',label:'Diæt / Ligger ude',kind:'check'},km:{key:'km',label:'Kørsel',kind:'km'}}; const v=['diaet','km'].filter(k=>a.p_keys.includes(k)).map(k=>P[k]); if(c) c.allowance_types=v; window.__alCalls=(window.__alCalls||[]); window.__alCalls.push(a.p_keys); return {data:v,error:null}; }
      if(fn==='sa_update_company'){ window.__updated=a; const c=db.companies.find(x=>x.id===a.p_id); if(c){c.max_interne=a.p_max_int;c.max_gaest=a.p_max_guest;} return {data:null,error:null}; }
      if(fn==='sa_invite_admin'){ window.__invited=a; return {data:'i',error:null}; }
      return {data:null,error:{message:'Ingen åben invitation'}}; },
    auth:{ onAuthStateChange(cb){authCb=cb;setTimeout(()=>cb('INITIAL_SESSION',window.__loggedIn?session:null),10);return {data:{subscription:{}}};},
      getSession:async()=>({data:{session:window.__loggedIn?session:null}}),
      signInWithPassword:async()=>{window.__loggedIn=true;setTimeout(()=>authCb('SIGNED_IN',session),10);return {error:null};},
      signOut:async()=>{window.__loggedIn=false;setTimeout(()=>authCb('SIGNED_OUT',null),0);return {error:null};},
      signUp:async()=>({data:{user:{identities:[1]},session:null},error:null}), updateUser:async()=>({error:null}), resetPasswordForEmail:async()=>({error:null}) },
    channel(){ const ch={on(t,f,cb){handlers.push({table:f.table,cb});return ch;}, subscribe(cb){setTimeout(()=>cb('SUBSCRIBED'),20);return ch;}}; return ch; }, removeChannel(){},
    storage:{from(){return {createSignedUrls:async(p)=>({data:p.map(x=>({path:x,signedUrl:''})),error:null}),upload:async()=>({error:null}),remove:async()=>({error:null})};}}
  };}};
  const rf=window.fetch.bind(window);
  window.fetch=async(u,o)=>{ u=String(u);
    if(u.indexOf('/.netlify/functions/crm-mail-send')>=0){ const b=JSON.parse(o.body); window.__sends.push(b);
      if(window.__sendFail) return new Response(JSON.stringify({error:'suppressed'}),{status:409});
      let th=b.thread_id?db.mail_threads.find(t=>t.id===b.thread_id):null;
      if(!th){ th={id:'th'+Math.random().toString(36).slice(2,6),account_id:b.account_id||null,contact_email:b.to,subject:b.subject,last_at:new Date().toISOString(),last_dir:'out',unread:false,created_at:new Date().toISOString()}; db.mail_threads.unshift(th); }
      db.mail_messages.push({id:'m'+Math.random().toString(36).slice(2,6),thread_id:th.id,direction:'out',from_email:'Morten <morten@unisjak.dk>',to_emails:[b.to],subject:b.subject,body_text:b.message,status:'sent',attachments:[],created_at:new Date().toISOString()});
      return new Response(JSON.stringify({ok:true,thread_id:th.id}),{status:200}); }
    if(u.indexOf('/.netlify/functions/crm-mail-attachment')>=0){ window.__attCalls=(window.__attCalls||[]); window.__attCalls.push(JSON.parse(o.body)); return new Response(JSON.stringify({ok:true,url:'https://files.example/x.pdf',filename:'tilbud.pdf'}),{status:200}); }
    return rf(u,o); };
})();
`;

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const res = []; const check = (n, ok, x) => res.push({ n, ok: !!ok, x });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage(); const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { window.__loggedIn = true; window.open = (u) => { window.__opened = window.__opened || []; const w = { location: { set href(v) { window.__opened.push(v); } }, close() {} }; return w; }; });
  await p.route('**/*', route => { const u = route.request().url(); if (u.startsWith('file://')) return route.continue();
    if (u.includes('supabase-js')) return route.fulfill({ contentType: 'application/javascript', body: FAKE });
    if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ contentType: 'application/javascript', body: require('fs').readFileSync('/opt/npm-tools/node_modules/@zenuml/core/dist/vendor/tailwindcss/tailwindcss.js','utf8') });
    if (u.endsWith('.js')) return route.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' });
    return route.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///mnt/user-data/outputs/index.html'); await p.waitForTimeout(1500);
  const txt = s => p.evaluate(s => (document.querySelector(s) || {}).innerText || '', s);


  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const d = window.__db, t = new Date(), iso = (dd, h, m) => new Date(dd.getFullYear(), dd.getMonth(), dd.getDate(), h, m).toISOString(), tom = new Date(t); tom.setDate(tom.getDate() + 1);
    S.profile = { id: 'u-sa', role: 'admin', company_id: 'c-munck', active: true, full_name: 'Morten' }; S.session = { user: { id: 'u-sa' } };
    S.company = { id: 'c-munck', industry: 'haandvaerk', modules: {} }; S.projects = [{ id: 'p1', name: 'E45 Kolding' }]; S.profiles = [{ id: 'u-sa', full_name: 'Morten' }, { id: 'u2', full_name: 'Svend Hansen' }];
    d.meetings.push({ id: 'mt1', company_id: 'c-munck', project_id: 'p1', title: 'Byggemøde med bygherre', starts_at: iso(tom, 10, 0), duration_min: 60, location: 'Skurvognen', note: 'Dagsorden', created_by: 'u-x' });
    d.meeting_invitees.push({ meeting_id: 'mt1', user_id: 'u2', company_id: 'c-munck' });
    d.absences.push({ id: 'ab1', user_id: 'u2', work_date: ymd(t), kind: 'ferie', hours: null }, { id: 'ab2', user_id: 'u-sa', work_date: ymd(t), kind: 'syg', hours: null });
    d.plan_zones.push({ id: 'z1', name: 'Strækning 3' }); d.plan_trades.push({ id: 'tr1', names: { da: 'Rørlægning' } });
    d.plan_cells.push({ id: 'pc1', project_id: 'p1', zone_id: 'z1', work_date: ymd(t), trade_id: 'tr1', crew_id: null, status: 'planlagt' }, { id: 'pc2', project_id: 'p1', zone_id: 'z1', work_date: ymd(t), trade_id: 'tr1', crew_id: null, status: 'stoppet' });
    window.ymd = ymd;
  });
  await p.evaluate(() => { applyIndustry(); document.getElementById('modal-sa') && 0; switchPcView('cal'); }); await p.waitForTimeout(800);
  const rootTxt = () => p.evaluate(() => [...document.querySelectorAll('.cal-root')].map(r => r.innerText).join('||'));
  let t = await rootTxt();
  check('C1 kalenderfane findes og viser uge', /Uge \d+/.test(t), t.slice(0, 200));
  check('C2 fravær med navn (leder ser alle)', /Svend Hansen · ferie/.test(t) && /Fravær · syg/.test(t), t.slice(0, 400));
  check('C3 planlagt arbejde grupperet pr. strækning, stoppede udeladt', /Strækning 3 · Rørlægning/.test(t) && !/Rørlægning, Rørlægning/.test(t), t.slice(0, 500));
  check('C4 nyt møde-knap for leder', await p.locator('.cal-root [data-act="cal-new"]').count() > 0);
  await p.evaluate(() => document.querySelector('.cal-root [data-act="cal-nav"][data-d="1"]').click()); await p.waitForTimeout(500);
  t = await rootTxt(); check('C5 næste uge viser møde i morgen (hvis samme uge) eller kan nås', /Uge \d+/.test(t));
  await p.evaluate(() => { CC.day = window.ymd(new Date()); CC.mode = 'week'; ccRender(); const tom = new Date(); tom.setDate(tom.getDate() + 1); document.querySelector('.cal-root [data-act="cal-day"][data-day="' + window.ymd(tom) + '"]').click(); }); await p.waitForTimeout(500);
  t = await rootTxt(); check('C6 mødet vises på dagen', /10:00 Byggemøde med bygherre/.test(t), t.slice(0, 300));
  // åbn møde som leder → formular
  await p.evaluate(() => document.querySelector('.cal-root [data-act="cal-meeting"]').click()); await p.waitForTimeout(500);
  check('C7 leder kan rette møde (formular)', await p.locator('.cal-root [data-ccf="title"]').count() > 0 && /Svend Hansen/.test(await rootTxt()));
  const chk = await p.evaluate(() => [...document.querySelectorAll('.cal-root [data-act="cal-inv"]')].filter(b => b.offsetParent || true).map(b => [b.dataset.id, b.className.includes('bg-sky-950')]));
  check('C8 eksisterende invitation er markeret', chk.some(c => c[0] === 'u2' && c[1]), JSON.stringify(chk));
  await p.evaluate(() => document.querySelector('.cal-root [data-act="cal-back"]').click());
  // nyt møde
  await p.evaluate(() => document.querySelector('.cal-root [data-act="cal-new"]').click()); await p.waitForTimeout(500);
  await p.evaluate(() => { const set = (n, v) => { const e = document.querySelector('.cal-root [data-ccf="' + n + '"]'); e.value = v; }; set('title', 'Opstart E45'); set('time', '14:30'); set('dur', '90'); set('location', 'Pladsen'); set('project_id', 'p1'); });
  await p.evaluate(() => document.querySelector('.cal-root [data-act="cal-inv"][data-id="u3"]').click()); await p.waitForTimeout(200);
  const kept = await p.evaluate(() => ({ t: document.querySelector('.cal-root [data-ccf="title"]').value, tm: document.querySelector('.cal-root [data-ccf="time"]').value }));
  check('C9 felter bevares når invitation tændes', kept.t === 'Opstart E45' && kept.tm === '14:30', JSON.stringify(kept));
  await p.evaluate(() => { window.__push = []; const of = window.fetch; window.fetch = (u, o) => { if (String(u).includes('push-notify')) { window.__push.push(JSON.parse(o.body)); return Promise.resolve(new Response('{}', { status: 200 })); } return of(u, o); }; });
  await p.evaluate(() => document.querySelector('.cal-root [data-act="cal-save"]').click()); await p.waitForTimeout(800);
  const mrow = await p.evaluate(() => ({ m: window.__db.meetings.find(x => x.title === 'Opstart E45'), inv: window.__db.meeting_invitees.filter(i => i.user_id === 'u3'), push: window.__push }));
  check('C10 møde gemt med tid, varighed, sted og sag', mrow.m && new Date(mrow.m.starts_at).getHours() === 14 && new Date(mrow.m.starts_at).getMinutes() === 30 && mrow.m.duration_min === 90 && mrow.m.location === 'Pladsen' && mrow.m.project_id === 'p1' && mrow.m.company_id === 'c-munck', JSON.stringify(mrow.m));
  check('C11 invitation gemt og push sendt til inviteret', mrow.inv.length === 1 && mrow.push.length === 1 && mrow.push[0].user_ids[0] === 'u3' && /Opstart E45/.test(mrow.push[0].title) && mrow.push[0].url === '/?open=cal', JSON.stringify(mrow.push));
  // slet (to tryk)
  await p.evaluate(() => { const m = CC.meetings.find(x => x.title === 'Opstart E45'); return ccOpen(m.id); }); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('.cal-root [data-act="cal-del"]').click()); await p.waitForTimeout(200);
  check('C12 slet kræver to tryk', await p.evaluate(() => window.__db.meetings.some(x => x.title === 'Opstart E45')));
  await p.evaluate(() => document.querySelector('.cal-root [data-act="cal-del"]').click()); await p.waitForTimeout(500);
  check('C13 møde slettet', !(await p.evaluate(() => window.__db.meetings.some(x => x.title === 'Opstart E45'))));
  // almindelig medarbejder: kun læsevisning, kun eget fravær, ingen "nyt møde"
  await p.evaluate(() => { S.profile = { id: 'u2', role: 'svend', company_id: 'c-munck', active: true, full_name: 'Svend Hansen' }; S.session = { user: { id: 'u2' } }; CC.form = null; return ccEnter(); }); await p.waitForTimeout(600);
  check('C14 medarbejder har ikke "nyt møde"', await p.locator('.cal-root [data-act="cal-new"]').count() === 0);
  await p.evaluate(() => { const tom = new Date(); tom.setDate(tom.getDate() + 1); CC.day = window.ymd(tom); ccRender(); document.querySelector('.cal-root [data-act="cal-meeting"]').click(); }); await p.waitForTimeout(500);
  t = await rootTxt(); check('C15 inviteret ser detaljer uden redigering', /Byggemøde med bygherre/.test(t) && /Skurvognen/.test(t) && !(await p.locator('.cal-root [data-ccf="title"]').count()), t.slice(0, 300));
  await p.evaluate(() => { CC.form = null; ccRender(); });
  // kalenderlink
  await p.evaluate(() => document.querySelector('.cal-root [data-act="cal-link"]').click()); await p.waitForTimeout(500);
  const lk = await p.evaluate(() => { const i = document.querySelector('#cal-link-sheet input'); const a = document.querySelector('#cal-link-sheet a[href^="webcal://"]'); return { v: i && i.value, a: a && a.getAttribute('href') }; });
  check('C16 kalenderlink vises som privat .ics-adresse + iPhone-link', /\/kalender\/(ab){32}\.ics$/.test(lk.v || '') && /^webcal:\/\/.*\/kalender\/(ab){32}\.ics$/.test(lk.a || ''), JSON.stringify(lk));
  await p.evaluate(() => document.querySelector('#cal-link-sheet [data-act="cal-reset"]').click()); await p.waitForTimeout(150);
  check('C17 nyt link kræver to tryk', await p.evaluate(() => /(ab){32}/.test(document.querySelector('#cal-link-sheet input').value)));
  await p.evaluate(() => document.querySelector('#cal-link-sheet [data-act="cal-reset"]').click()); await p.waitForTimeout(500);
  check('C18 nyt link vises', await p.evaluate(() => /(cd){32}/.test(document.querySelector('#cal-link-sheet input').value)));
  await p.evaluate(() => document.querySelector('#cal-link-sheet').remove());
  // gæst uden tilsynsret
  await p.evaluate(() => { S.profile = { id: 'u3', role: 'gaest', guest_kind: 'entreprenor', company_id: 'c-munck', active: true }; S.session = { user: { id: 'u3' } }; return ccEnter(); }); await p.waitForTimeout(500);
  check('C19 gæst uden tilsyn kan ikke oprette møder', await p.locator('.cal-root [data-act="cal-new"]').count() === 0);
  await p.evaluate(() => { S.profile = { id: 'u3', role: 'gaest', guest_kind: 'tilsyn', company_id: 'c-munck', active: true }; return ccEnter(); }); await p.waitForTimeout(500);
  check('C20 bygherre/tilsyn kan oprette møder', await p.locator('.cal-root [data-act="cal-new"]').count() > 0);
  await p.evaluate(() => { S.profile = { id: 'u-sa', role: 'admin', company_id: 'c-munck', active: true }; S.session = { user: { id: 'u-sa' } }; CC.form = null; CC.mode = 'week'; CC.day = window.ymd(new Date()); return ccEnter(); }); await p.waitForTimeout(500);
  await p.setViewportSize({ width: 390, height: 800 });
  const ov = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  check('C21 mobil uden vandret scroll', ov.sw <= ov.cw + 1, JSON.stringify(ov));
  await p.evaluate(() => { showScreen('app'); document.body.classList.add('force-mobile'); switchTab('cal'); }); await p.waitForTimeout(700);
  await p.screenshot({ path: '/var/tmp/cal_co_mobile.png' });
  await p.setViewportSize({ width: 1280, height: 900 }); await p.evaluate(() => { document.body.classList.remove('force-mobile'); switchPcView('cal'); }); await p.waitForTimeout(700); await p.screenshot({ path: '/var/tmp/cal_co_desktop.png' });
  check('C22 ingen sidefejl', errors.length === 0, errors.join('|'));
  console.log(res.map(r => (r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : ' :: ' + String(r.x).slice(0, 300))).join('\n'));
  await browser.close(); process.exit(res.every(r => r.ok) ? 0 : 1);
})();
