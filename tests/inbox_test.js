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
    crm_events:[], mail_threads:[], mail_messages:[], app_settings:[], audit:[]
  };
  const handlers=[]; window.__db=db; window.__handlers=handlers; window.__calls=[]; window.__sends=[];
  function qb(table){
    const st={table,filters:[],op:'select',row:null,single:false,maybe:false};
    const api={ select(){return api;}, eq(c,v){st.filters.push(r=>r[c]===v);return api;}, order(){return api;}, limit(){return api;},
      ilike(c,v){const n=String(v).split('%').join('').split(String.fromCharCode(92)).join('').toLowerCase();st.filters.push(r=>String(r[c]||'').toLowerCase().includes(n));return api;}, in(c,v){st.filters.push(r=>v.includes(r[c]));return api;}, single(){st.single=true;return api;}, maybeSingle(){st.maybe=true;return api;},
      insert(r){st.op='insert';st.row=r;return api;}, update(r){st.op='update';st.row=r;return api;}, delete(){st.op='delete';return api;},
      then(res,rej){ try{res(run());}catch(e){rej&&rej(e);} } };
    function run(){
      window.__calls.push(st.op+':'+table); const tbl=db[table]; if(!tbl) return {data:null,error:{message:'ukendt tabel '+table}}; let data; const match=r=>st.filters.every(f=>f(r));
      if(st.op==='select') data=tbl.filter(match).map(r=>Object.assign({},r));
      else if(st.op==='insert'){ const rows=[].concat(st.row).map(r=>Object.assign({id:table+Math.random().toString(36).slice(2,8),created_at:new Date().toISOString()},r)); 
        if(table==='crm_contacts'&&rows.some(r=>r.email&&tbl.some(x=>x.account_id===r.account_id&&x.email===r.email))) return {data:null,error:{message:'duplicate key value violates unique constraint'}};
        if(table==='crm_events'&&rows.some(r=>r.kind!=='note')) return {data:null,error:{message:'new row violates row-level security policy'}};
        rows.forEach(r=>tbl.push(r)); data=rows; }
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
  await p.evaluate(() => {
    const d = window.__db, now = new Date().toISOString();
    d.mail_threads.push({ id: 't1', account_id: 'a-munck', contact_email: 'mios@munck.dk', subject: 'Tilbud på UniSjak', last_at: now, last_dir: 'in', unread: true, created_at: now },
      { id: 't2', account_id: null, contact_email: 'lars@vvs.dk', subject: 'Spørgsmål om pris', last_at: new Date(Date.now() - 1e6).toISOString(), last_dir: 'in', unread: false, created_at: now });
    d.mail_messages.push({ id: 'm1', thread_id: 't1', direction: 'in', from_email: 'mios@munck.dk', to_emails: ['x'], subject: 'Tilbud', body_text: 'Se vedhæftet tilbud', resend_id: 'r1', attachments: [{ id: 'a1', filename: 'tilbud.pdf', size: 250000 }], created_at: now },
      { id: 'm2', thread_id: 't2', direction: 'in', from_email: 'lars@vvs.dk', to_emails: ['x'], subject: 'Pris', body_text: 'Hvad koster det med fire svende?', attachments: [], created_at: now });
  });
  await p.evaluate(async () => { await saReload(); document.querySelector('[data-act="sa-tab"][data-tab="indbakke"]').click(); }); await p.waitForTimeout(600);
  let t = await txt('#sa-main');
  check('I1 indbakke viser begge tråde + søgefelt', /Tilbud på UniSjak/.test(t) && /Spørgsmål om pris/.test(t) && await p.locator('[data-sa-f="iq"]').count() > 0, t.slice(0, 200));
  await p.evaluate(() => document.querySelector('[data-act="sa-ifilter"][data-f="unread"]').click()); await p.waitForTimeout(300);
  t = await txt('#sa-main'); check('I2 kun ulæste', /Tilbud på UniSjak/.test(t) && !/Spørgsmål om pris/.test(t), t.slice(0, 200));
  await p.evaluate(() => document.querySelector('[data-act="sa-ifilter"][data-f="all"]').click()); await p.waitForTimeout(200);
  await p.fill('[data-sa-f="iq"]', 'fire svende'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  t = await txt('#sa-main'); check('I3 søgning i mailtekst finder tråd 2', /Spørgsmål om pris/.test(t) && !/Tilbud på UniSjak/.test(t), t.slice(0, 200));
  await p.fill('[data-sa-f="iq"]', 'zzzz'); await p.evaluate(() => document.querySelector('[data-act="sa-isearch"]').click()); await p.waitForTimeout(400);
  t = await txt('#sa-main'); check('I4 ingen resultater', /Ingen mails passer/.test(t), t.slice(0, 200));
  await p.fill('[data-sa-f="iq"]', ''); await p.evaluate(() => document.querySelector('[data-act="sa-isearch"]').click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-act="sa-thread"][data-id="t1"]').click()); await p.waitForTimeout(600);
  check('I5 vedhæftning er knap med størrelse', await p.locator('[data-act="sa-att"]').count() === 1 && /tilbud\.pdf/.test(await txt('[data-act="sa-att"]')) && /KB/.test(await txt('[data-act="sa-att"]')));
  await p.evaluate(() => document.querySelector('[data-act="sa-att"]').click()); await p.waitForTimeout(500);
  const st = await p.evaluate(() => ({ calls: window.__attCalls, opened: window.__opened }));
  check('I6 vedhæftning hentes og åbnes', st.calls && st.calls[0].message_id === 'm1' && st.calls[0].index === 0 && st.opened && st.opened[0] === 'https://files.example/x.pdf', JSON.stringify(st));
  // svar med fil
  require('fs').writeFileSync('/tmp/fil.txt', 'hej');
  await p.setInputFiles('input[data-chg="sa-files"]', '/tmp/fil.txt'); await p.waitForTimeout(300);
  check('I7 valgt fil vises', /fil\.txt/.test(await txt('#sa-files')));
  await p.fill('[data-sa-f="reply"]', 'Tak, her er filen'); await p.evaluate(() => document.querySelector('[data-act="sa-reply"]').click()); await p.waitForTimeout(700);
  const sent = await p.evaluate(() => window.__sends);
  check('I8 svar sendt med vedhæftning', sent.length === 1 && sent[0].attachments && sent[0].attachments[0].filename === 'fil.txt' && sent[0].attachments[0].content === Buffer ? true : sent.length === 1 && sent[0].attachments && sent[0].attachments[0].filename === 'fil.txt' && sent[0].attachments[0].content === 'aGVq', JSON.stringify(sent));
  // videresend
  await p.evaluate(() => document.querySelector('[data-act="sa-fwd"]').click()); await p.waitForTimeout(400);
  const fw = await p.evaluate(() => ({ s: document.querySelector('[data-sa-f="subject"]').value, m: document.querySelector('[data-sa-f="message"]').value }));
  check('I9 videresend udfylder emne og tekst', /^Vs: /.test(fw.s) && /Videresendt/.test(fw.m), JSON.stringify(fw));
  check('I10 ingen sidefejl', errors.length === 0, errors.join('|'));
  console.log(res.map(r => (r.ok ? 'PASS ' : 'FAIL ') + r.n + (r.ok ? '' : ' :: ' + String(r.x).slice(0, 300))).join('\n'));
  console.log(res.filter(r => !r.ok).length ? 'FEJL' : 'ALT OK'); await browser.close();
})();
