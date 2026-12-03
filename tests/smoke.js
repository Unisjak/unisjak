// Røgtest: kører index.html i rigtig Chrome med en falsk Supabase-backend (ingen netværk).
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');

const MINI_CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}}';
const FAKE_SUPABASE = `
(function(){
  const CID='c1', ME='u-formand', SV='u-svend';
  const db = {
    companies:[{id:CID,name:'Test Entreprenør'}],
    profiles:[{id:ME,company_id:CID,full_name:'Morten Formand',role:'admin',active:true},{id:SV,company_id:CID,full_name:'Jeppe Svend',role:'svend',active:true}],
    projects:[{id:'p1',company_id:CID,name:'Hovedgade 12',case_number:'1001',status:'aktiv',lat:56.46,lng:10.03,created_at:'2026-11-01T10:00:00Z'}],
    project_members:[{project_id:'p1',user_id:SV,company_id:CID}],
    week_approvals:[], photo_entries:[], tasks:[], time_entries:[], shifts:[], invitations:[]
  };
  const handlers = [];
  window.__db = db; window.__handlers = handlers; window.__calls = [];
  function qb(table){
    const st={table,filters:[],op:'select',row:null,single:false,maybe:false};
    const api={
      select(){ if(st.op==='select'||st.op==='insert'||st.op==='update'||st.op==='upsert') {} return api; },
      eq(c,v){ st.filters.push(r=>r[c]===v); return api; },
      is(c,v){ st.filters.push(r=>(r[c]==null)===(v===null)); return api; },
      gte(c,v){ st.filters.push(r=>r[c]>=v); return api; },
      lte(c,v){ st.filters.push(r=>r[c]<=v); return api; },
      order(){ return api; }, limit(){ return api; },
      single(){ st.single=true; return api; }, maybeSingle(){ st.maybe=true; return api; },
      insert(r){ st.op='insert'; st.row=r; return api; },
      update(r){ st.op='update'; st.row=r; return api; },
      upsert(r){ st.op='upsert'; st.row=r; return api; },
      delete(){ st.op='delete'; return api; },
      then(res,rej){ try{ res(run()); }catch(e){ rej&&rej(e); } }
    };
    function run(){
      window.__calls.push(st.op+':'+table);
      const tbl=db[table]; let data;
      const match=r=>st.filters.every(f=>f(r));
      if(st.op==='select') data=tbl.filter(match);
      else if(st.op==='insert'){ const rows=[].concat(st.row).map(r=>Object.assign({id:'id'+Math.random().toString(36).slice(2,8),created_at:new Date().toISOString()},r)); rows.forEach(r=>tbl.push(r)); data=rows; }
      else if(st.op==='upsert'){ const r=Object.assign({id:'id'+Math.random().toString(36).slice(2,8)},st.row); tbl.push(r); data=[r]; }
      else if(st.op==='update'){ data=tbl.filter(match); data.forEach(r=>Object.assign(r,st.row)); }
      else if(st.op==='delete'){ const del=tbl.filter(match); del.forEach(r=>tbl.splice(tbl.indexOf(r),1)); data=del; }
      if(st.single||st.maybe) return {data:data[0]||null,error:(st.single&&!data[0])?{message:'no row'}:null};
      return {data,error:null};
    }
    return api;
  }
  let authCb=null;
  const session={user:{id:ME,email:'morten@test.dk',user_metadata:{}},access_token:'x'};
  window.supabase={createClient(){ return {
    from:qb,
    rpc:async()=>({data:null,error:{message:'Ingen åben invitation'}}),
    auth:{
      onAuthStateChange(cb){ authCb=cb; setTimeout(()=>cb('INITIAL_SESSION',window.__loggedIn?session:null),10); return {data:{subscription:{}}}; },
      getSession:async()=>({data:{session:window.__loggedIn?session:null}}),
      signInWithPassword:async()=>{ window.__loggedIn=true; setTimeout(()=>authCb('SIGNED_IN',session),10); return {error:null}; },
      signOut:async()=>{ window.__loggedIn=false; setTimeout(()=>authCb('SIGNED_OUT',null),0); return {error:null}; },
      signUp:async()=>({data:{user:{identities:[1]},session:null},error:null}),
      updateUser:async()=>({error:null}), resetPasswordForEmail:async()=>({error:null})
    },
    channel(){ const ch={on(t,f,cb){ handlers.push({table:f.table,cb}); return ch; }, subscribe(cb){ setTimeout(()=>cb('SUBSCRIBED'),20); return ch; }}; return ch; },
    removeChannel(){},
    storage:{from(){ return {
      createSignedUrls:async(paths)=>({data:paths.map(p=>({path:p,signedUrl:'data:image/gif;base64,R0lGODlhAQABAAAAACw='})),error:null}),
      upload:async()=>({error:null}), remove:async()=>({error:null})
    };}}
  };}};
})();
`;

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const results = [];
  const check = (name, ok, extra) => { results.push({ name, ok: !!ok, extra }); };

  for (const viewport of [{ width: 1280, height: 800, label: 'PC' }, { width: 390, height: 800, label: 'MOBIL' }]) {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push('console: ' + m.text()); });
    await page.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith('file://')) return route.continue();
      if (u.includes('supabase-js')) return route.fulfill({ contentType: 'application/javascript', body: FAKE_SUPABASE });
      if (u.endsWith('.js') || u.includes('tailwindcss')) return route.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' });
      return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    });
    await page.goto('file:///mnt/user-data/outputs/index.html');
    await page.addStyleTag({ content: MINI_CSS });
    await page.waitForTimeout(300);
    check(viewport.label + ': loginskærm vises', await page.isVisible('#auth-screen'));
    check(viewport.label + ': ingen hardcodet login-fejl ved start', errors.length === 0, errors.join(' | '));

    await page.fill('#login-email', 'morten@test.dk');
    await page.fill('#login-password', 'testtest1');
    await page.click('#btn-login');
    await page.waitForTimeout(600);
    check(viewport.label + ': app vises efter login', await page.isVisible('#app-root'));
    check(viewport.label + ': auth-skærm skjult', !(await page.isVisible('#auth-screen')));

    const mobile = viewport.width < 768;
    const sel = mobile ? '#case-selector' : '#pc-case-selector';
    check(viewport.label + ': sag i vælger', (await page.inputValue(sel)) === 'p1');
    check(viewport.label + ': Live-status', /Live/.test(await page.textContent(mobile ? '#live-text' : '#pc-cloud-badge')));

    // Vagtplan-gitter (admin ser alle medarbejdere)
    if (mobile) await page.evaluate(() => switchTab('shifts')); else await page.evaluate(() => switchPcView('shifts'));
    await page.waitForTimeout(100);
    const gridSel = mobile ? '#m-shifts-body' : '#pc-shifts-grid';
    const cells = await page.$$eval(gridSel + ' [data-act="edit-shift"]', els => els.length);
    check(viewport.label + ': vagtplan-gitter har 2 x 7 felter', cells === 14, 'felter: ' + cells);

    // Opret vagt via modal
    await page.click(gridSel + ' [data-act="edit-shift"]');
    check(viewport.label + ': vagt-modal åbner', await page.isVisible('#modal-shift'));
    await page.click('#modal-shift button:has-text("Gem vagt")');
    await page.waitForTimeout(100);
    const shiftsInDb = await page.evaluate(() => window.__db.shifts.length);
    check(viewport.label + ': vagt gemt via upsert', shiftsInDb === 1);
    check(viewport.label + ': vagt vises i gitter', /06:00–15:30/.test(await page.textContent(gridSel)));

    // Realtime: en svend registrerer timer -> formand ser det uden genindlæsning
    const monday = await page.evaluate(() => fmtDate(mondayOf(new Date())));
    await page.evaluate(m => {
      const row = { id: 'rt1', company_id: 'c1', project_id: 'p1', user_id: 'u-svend', work_date: m, start_time: '06:00:00', end_time: '14:30:00', break_minutes: 30, hours: 8, notes: 'Rør i kælder', created_at: new Date().toISOString() };
      window.__handlers.filter(h => h.table === 'time_entries').forEach(h => h.cb({ eventType: 'INSERT', new: row, old: {} }));
    }, monday);
    await page.waitForTimeout(150);
    if (!mobile) {
      await page.evaluate(() => switchPcView('overview'));
      await page.waitForTimeout(100);
      const t = await page.textContent('#pc-week-table-body');
      check('PC: realtime-timer vises hos formand', /Jeppe Svend/.test(t) && /Rør i kælder/.test(t) && /8,0 t/.test(t), t.slice(0, 120));
      check('PC: knappen Godkend alle vises', await page.isVisible('#pc-btn-approve-all'));
    } else {
      await page.evaluate(() => switchTab('timer'));
      await page.waitForTimeout(100);
      check('MOBIL: realtime-timer i godkendelsesliste', /Jeppe Svend/.test(await page.textContent('#m-approvals')));
    }

    // Realtime: nyt KS-foto (kort + liste)
    await page.evaluate(() => {
      const row = { id: 'ph1', company_id: 'c1', project_id: 'p1', user_id: 'u-svend', kind: 'ks', note: '<img src=x onerror=alert(1)>Revne i væg', image_path: 'c1/p1/a.jpg', lat: 56.46, lng: 10.03, created_at: new Date().toISOString() };
      window.__handlers.filter(h => h.table === 'photo_entries').forEach(h => h.cb({ eventType: 'INSERT', new: row, old: {} }));
    });
    await page.waitForTimeout(250);
    const ksHtml = await page.innerHTML(mobile ? '#ks-list' : '#pc-ks-grid');
    check(viewport.label + ': KS-foto vises live', /Revne i væg/.test(ksHtml));
    check(viewport.label + ': XSS escapes (ingen rå <img onerror>)', !/<img src=x onerror/.test(ksHtml) && /&lt;img/.test(ksHtml));
    check(viewport.label + ': signeret URL sat på billede', /data:image\/gif/.test(ksHtml));

    // Opgave + realtime-toggle
    await page.evaluate(() => { const i = document.getElementById(window.innerWidth < 768 ? 'mobile-quick-task-input' : 'pc-quick-task-input'); i.value = 'Piberør'; });
    await page.evaluate(() => addTask(window.innerWidth < 768 ? 'mobile' : 'pc'));
    await page.waitForTimeout(150);
    check(viewport.label + ': opgave oprettet', (await page.evaluate(() => window.__db.tasks.length)) === 1);
    check(viewport.label + ': opgave vises', /Piberør/.test(await page.innerHTML(mobile ? '#tasks-list' : '#pc-tasks-list')));

    // Godkend uge -> låser svendens uge (via PC-knap eller funktion)
    await page.evaluate(m => toggleApproval('u-svend', m), monday);
    await page.waitForTimeout(100);
    check(viewport.label + ': uge godkendt i DB', (await page.evaluate(() => window.__db.week_approvals.length)) === 1);

    // Team-panel
    if (mobile) await page.evaluate(() => switchTab('admin')); else await page.evaluate(() => switchPcView('admin'));
    await page.waitForTimeout(100);
    const teamHtmlStr = await page.innerHTML(mobile ? '#mobile-admin-root' : '#pc-admin-root');
    check(viewport.label + ': team-panel viser medarbejdere, invitation, hold', /Jeppe Svend/.test(teamHtmlStr) && /Inviter medarbejder/.test(teamHtmlStr) && /Sager &amp; hold/.test(teamHtmlStr));

    // Log ud
    await page.evaluate(() => doLogout());
    await page.waitForTimeout(200);
    check(viewport.label + ': log ud viser loginskærm', await page.isVisible('#auth-screen'));

    check(viewport.label + ': ingen JS-fejl i hele forløbet', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Svend-visning
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const svendFake = FAKE_SUPABASE.replace("const session={user:{id:ME", "const session={user:{id:SV");
    await page.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith('file://')) return route.continue();
      if (u.includes('supabase-js')) return route.fulfill({ contentType: 'application/javascript', body: svendFake.replace("role:'admin'", "role:'admin'") });
      if (u.endsWith('.js') || u.includes('tailwindcss')) return route.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' });
      return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    });
    await page.goto('file:///mnt/user-data/outputs/index.html');
    await page.addStyleTag({ content: MINI_CSS });
    await page.waitForTimeout(200);
    await page.fill('#login-email', 'jeppe@test.dk');
    await page.fill('#login-password', 'testtest1');
    await page.click('#btn-login');
    await page.waitForTimeout(600);
    check('SVEND: app vises', await page.isVisible('#app-root'));
    check('SVEND: rolle vises som Svend', /Svend/.test(await page.textContent('#user-role-label')));
    await page.evaluate(() => switchTab('shifts'));
    const hasGrid = await page.$('#m-shifts-body [data-act="edit-shift"]');
    check('SVEND: ingen redigérbart vagt-gitter (kun egen liste)', !hasGrid);
    check('SVEND: ingen medarbejder-administration', !/Inviter medarbejder/.test(await page.innerHTML('#mobile-admin-root')));
    check('SVEND: ingen JS-fejl', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  let failed = 0;
  results.forEach(r => { if (!r.ok) failed++; console.log((r.ok ? 'OK   ' : 'FEJL ') + r.name + (r.ok || !r.extra ? '' : '  -> ' + r.extra)); });
  console.log('\n' + (results.length - failed) + '/' + results.length + ' bestået');
  process.exit(failed ? 1 : 0);
})();
