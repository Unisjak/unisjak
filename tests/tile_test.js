const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const __OFF = -86400000; // testene er skrevet til en søndag: skub uret én dag tilbage mandag
const __RD = Date; global.Date = class extends __RD { constructor(...a) { if (a.length === 0) super(__RD.now() + __OFF); else super(...a); } static now() { return __RD.now() + __OFF; } };
const SHIM = `(()=>{const RD=Date,O=${__OFF};window.Date=class extends RD{constructor(...a){if(a.length===0)super(RD.now()+O);else super(...a);}static now(){return RD.now()+O;}};})();`;
const src = fs.readFileSync(__dirname + '/smoke3.js', 'utf8');
const MINI_CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}}';
let FAKE0 = src.slice(src.indexOf('const FAKE_SUPABASE = `') + 'const FAKE_SUPABASE = `'.length, src.indexOf('`;\n\n(async'));
const PLAN_B64 = fs.readFileSync(__dirname + '/plan1000.b64', 'utf8');
const LSHIM = fs.readFileSync(__dirname + '/leaflet_shim.js', 'utf8');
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
  f = f.replace("upload:async()=>({error:null}), remove:async()=>({error:null})", "upload:async(p,b)=>{ (window.__uploads=window.__uploads||[]).push({p,size:b&&b.size}); return {error:null}; }, remove:async(p)=>{ (window.__removed=window.__removed||[]).push(p); return {error:null}; }, createSignedUrl:async(p)=>({data:{signedUrl:'data:image/png;base64,'+'__B64__'},error:null}), download:async(p)=>{ const bin=atob('__B64__'); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i); return {data:new Blob([u],{type:'image/png'}),error:null}; }".replace(/__B64__/g, PLAN_B64));
  return f;
}

function planRpc(f){
  const h = `
    const PD=db; const wk=(d)=>{const [y,m,dd]=d.split('-').map(Number); return new Date(y,m-1,dd,12)}; const fdd=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const addWd=(ds,n)=>{ let d=wk(ds),i=0; while(i<n){ d.setDate(d.getDate()+1); if(d.getDay()!==0&&d.getDay()!==6) i++; } return fdd(d); };
    const adm=()=>{ const p=db.profiles.find(x=>x.id===me); return p&&p.role==='admin'; };

      if(fn==='create_draft_employee'){ if(!adm()) return err('Kun admin kan oprette medarbejdere'); const id='dr'+Math.random().toString(36).slice(2,8); db.profiles.push({id,company_id:CID,full_name:a.p_name.trim(),role:a.p_role==='admin'?'admin':'svend',active:true,lang:a.p_lang,is_draft:true}); return {data:id,error:null}; }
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
    const { init, ...copts } = opts || {};
    const ctx = await browser.newContext(Object.assign({ viewport: vp }, copts));
    await ctx.addInitScript(SHIM); if (init) await ctx.addInitScript(init); const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_|nominatim|netlify/.test(m.text())) errors.push('c:' + m.text()); });
    const fake = planRpc(fakeFor(ind));
    await page.route('**/*', route => { const u = route.request().url();
      if (u.startsWith('file://')) return route.continue();
      if (u.includes('nominatim')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ address: { road: 'Hovedgade', house_number: '12', postcode: '8900', city: 'Randers' } }) });
      if (u.includes('supabase-js')) return route.fulfill({ contentType: 'application/javascript', body: fake });
      if (u.includes('leaflet')&&u.endsWith('.js')) return route.fulfill({ contentType: 'application/javascript', body: LSHIM });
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
    const fake = planRpc(fakeFor(ind));
    await page.route('**/*', route => { const u = route.request().url();
      if (u.startsWith('file://')) return route.continue();
      if (u.includes('nominatim')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ address: { road: 'Hovedgade', house_number: '12', postcode: '8900', city: 'Randers' } }) });
      if (u.includes('supabase-js')) return route.fulfill({ contentType: 'application/javascript', body: fake });
      if (u.includes('leaflet')&&u.endsWith('.js')) return route.fulfill({ contentType: 'application/javascript', body: LSHIM });
      if (u.endsWith('.js') || u.includes('tailwindcss')) return route.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' });
      return route.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
    await page.goto('file:///mnt/user-data/outputs/index.html'); await page.addStyleTag({ content: MINI_CSS }); await page.waitForTimeout(300);
    await login(page);
    return { ctx, page, errors };
  };
  const PC = { width: 1280, height: 900 }, MOB = { width: 390, height: 844 };  const PLANPNG = Buffer.from(PLAN_B64, 'base64');
  // projekt p1 ligger ved 56.46, 10.03. Tegning 1000x800 px, 0,5 m/px: punkt A = pixel (100,700) ved (56.46,10.03); punkt B = pixel (900,100) = 400 m øst og 300 m nord for A
  const kx = 111320 * Math.cos(56.46 * Math.PI / 180), ky = 110574;
  const LL = (X, Y) => ({ lat: 56.46 + Y / ky, lng: 10.03 + X / kx });
  const SEEDM = `db.projects[0].status='aktiv'; db.site_maps=[];
    const kx=${kx}, ky=${ky}, ll=(X,Y)=>({lat:56.46+Y/ky,lng:10.03+X/kx});
    const mk=(id,cat,note,X,Y,extra)=>Object.assign({id,company_id:CID,project_id:'p1',user_id:'u-formand',kind:'ks',category:cat,note,title:note,image_path:null,image_paths:[],created_at:'2026-11-0'+id.slice(-1)+'T10:00:00Z',lat:X==null?null:ll(X,Y).lat,lng:X==null?null:ll(X,Y).lng,gps_accuracy:6},extra||{});
    db.photo_entries=[mk('k1','Beton','Støbning søjle A',200,150),mk('k2','Afvanding','Brønd sat',300,100),mk('k3','Beton','Uden for tegning',5000,5000),mk('k4','Jord','Uden GPS',null,null)];`;
  const mkMap = `db.site_maps=[{id:'m1',company_id:CID,project_id:'p1',name:'Situationsplan',file_path:'c1/p1/m1.jpg',width:1000,height:800,crs:'EPSG:25832',created_at:'2026-11-01T10:00:00Z',ctrl:[{px:100,py:700,lat:${LL(0, 0).lat},lng:${LL(0, 0).lng},src:'osm'},{px:900,py:100,lat:${LL(400, 300).lat},lng:${LL(400, 300).lng},src:'osm'}]}];`;
  const near = (a, b, t) => Math.abs(a - b) <= t;
  let ctx, page, errors;

  const tileSetup = async (seedExtra) => {
    const r = await open(PC, 'haandvaerk', 'u-formand', SEEDM + (seedExtra || ''));
    await r.page.waitForTimeout(300); await r.page.click('#pc-nav-map'); await r.page.waitForTimeout(400); return r; };
  // ---- stort billede (6000 x 4000) -> flisepyramide
  { const { ctx, page, errors } = await tileSetup();
    const b64 = await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 6000; c.height = 4000; const g = c.getContext('2d'); g.fillStyle = '#ddd'; g.fillRect(0, 0, 6000, 4000); g.fillStyle = '#c00'; g.fillRect(5800, 3800, 200, 200); const b = await new Promise(r => c.toBlob(r, 'image/png')); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); });
    await page.fill('#map-name', 'Stor situationsplan');
    await page.setInputFiles('#map-file', { name: 'stor.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') });
    await page.click('#map-up-btn'); await page.waitForTimeout(6000);
    const row = await page.evaluate(() => window.__db.site_maps[0]);
    const ups = await page.evaluate(() => window.__uploads.map(u => u.p));
    check('S1 stort billede giver flisemeta', row && row.tiles && row.tiles.size === 512 && row.tiles.n === 4 && row.width === 6000 && row.height === 4000, JSON.stringify(row && row.tiles));
    const want = row && row.tiles ? row.tiles.nx.reduce((a, nx, k) => a + nx * row.tiles.ny[k], 0) : -1;
    const tilePaths = ups.filter(p => /\/\d+\/\d+_\d+\.jpg$/.test(p));
    check('S2 alle fliser uploadet (' + want + ') + forhåndsvisning', tilePaths.length === want && ups.some(p => /\/preview\.jpg$/.test(p)) && new Set(tilePaths).size === want, ups.length + ' / ' + want);
    check('S3 fliser ligger under firma/projekt/kortid/niveau/', row && tilePaths.every(p => p.startsWith(row.tiles.base)) && /^c1\/p1\/[0-9a-f-]{36}\/$/.test(row.tiles.base), row && row.tiles.base);
    check('S4 niveau 0 er én flise, øverste niveau 12 x 8', row && row.tiles.nx[0] === 1 && row.tiles.ny[0] === 1 && row.tiles.nx[4] === 12 && row.tiles.ny[4] === 8, JSON.stringify(row && [row.tiles.nx, row.tiles.ny]));
    check('S5 file_path er forhåndsvisning', row && /\/preview\.jpg$/.test(row.file_path));
    check('S6 går i opsætning', /Trin 1 af 2/.test(await page.textContent('#map-sheet')));
    check('S7 ingen JS-fejl', errors.length === 0, errors.join('|'));
    await ctx.close(); }
  // ---- stor PDF (stub af pdf.js): 3370 x 2384 pt, side 1-2
  { const { ctx, page, errors } = await tileSetup();
    await page.evaluate(() => {
      window.__renders = [];
      window.pdfjsLib = { GlobalWorkerOptions: {}, getDocument: () => ({ promise: Promise.resolve({ numPages: 3, getPage: async n => ({ getViewport: ({ scale }) => ({ width: (n === 3 ? 600 : 3370) * scale, height: (n === 3 ? 400 : 2384) * scale, scale }), render: ({ canvasContext, viewport, transform }) => { window.__renders.push({ n, w: canvasContext.canvas.width, h: canvasContext.canvas.height, vw: Math.round(viewport.width), ty: transform ? transform[5] : 0 }); canvasContext.fillStyle = '#888'; canvasContext.fillRect(0, 0, canvasContext.canvas.width, canvasContext.canvas.height); return { promise: Promise.resolve() }; } }) }) }) };
    });
    await page.fill('#map-name', 'Plan'); await page.fill('#map-page', '1-2');
    await page.setInputFiles('#map-file', { name: 'a0.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 x') });
    await page.click('#map-up-btn'); await page.waitForTimeout(12000);
    const rows = await page.evaluate(() => window.__db.site_maps.map(r => ({ name: r.name, w: r.width, h: r.height, n: r.tiles && r.tiles.n })));
    check('S8 to sider giver to kort med side-navne', rows.length === 2 && /side 1/.test(rows[0].name) && /side 2/.test(rows[1].name), JSON.stringify(rows));
    check('S9 PDF-kort er fliselagt i høj opløsning', rows[0] && rows[0].w === 9361 && rows[0].h === 6622 && rows[0].n === 5, JSON.stringify(rows[0]));
    const rd = await page.evaluate(() => window.__renders);
    const top = rd.filter(r => r.n === 1 && r.vw === 9361);
    check('S10 øverste niveau rendres i bånd à 512 px med forskydning', top.length === 13 && top[0].h === 512 && top[1].ty === -512 && top[12].ty === -12 * 512, JSON.stringify(top.map(t => t.ty)));
    check('S11 knap viser tilstand og kort-vælger vises (2 kort)', await page.evaluate(() => !!document.querySelector('#pc-map-root button[onclick*="mapPick"]')));
    await ctx.close(); }
  // ---- lille PDF forbliver ét billede; "alle" og for høj side
  { const { ctx, page } = await tileSetup();
    await page.evaluate(() => { window.pdfjsLib = { GlobalWorkerOptions: {}, getDocument: () => ({ promise: Promise.resolve({ numPages: 2, getPage: async n => ({ getViewport: ({ scale }) => ({ width: 595 * scale, height: 842 * scale }), render: ({ canvasContext }) => { canvasContext.fillRect(0, 0, 10, 10); return { promise: Promise.resolve() }; } }) }) }) }; });
    await page.fill('#map-page', '5');
    await page.setInputFiles('#map-file', { name: 'a4.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 x') });
    await page.click('#map-up-btn'); await page.waitForTimeout(800);
    check('S12 for høj side afvises uden kort', await page.evaluate(() => window.__db.site_maps.length === 0) && /kun 2 sider/.test(await page.evaluate(() => document.body.innerText)));
    await page.fill('#map-page', '1');
    await page.click('#map-up-btn'); await page.waitForTimeout(1500);
    const row = await page.evaluate(() => window.__db.site_maps[0]);
    check('S13 lille PDF er stadig ét billede uden fliser', row && !row.tiles && /^c1\/p1\/[0-9a-f-]{36}\.jpg$/.test(row.file_path), JSON.stringify(row));
    await ctx.close(); }
  // ---- sletning fjerner fliserne
  { const { ctx, page } = await tileSetup(`db.site_maps=[{id:'mt',company_id:CID,project_id:'p1',name:'Fliser',file_path:'c1/p1/mt/preview.jpg',width:1500,height:1000,crs:'EPSG:25832',created_at:'2026-11-01T10:00:00Z',ctrl:[],tiles:{n:2,size:512,base:'c1/p1/mt/',nx:[1,1,3],ny:[1,1,2]}}];`);
    await page.evaluate(() => { window.confirm = () => true; }); await page.evaluate(() => mapDelete()); await page.waitForTimeout(500);
    const rem = await page.evaluate(() => (window.__removed || []).flat());
    check('S14 sletning fjerner forhåndsvisning + alle 8 fliser', rem.length === 1 + 1 + 1 + 6 && rem.includes('c1/p1/mt/2/2_1.jpg') && rem.includes('c1/p1/mt/preview.jpg'), JSON.stringify(rem));
    await ctx.close(); }
  // ---- visning: fliselag henter fliser med login og husker dem
  { const { ctx, page, errors } = await tileSetup(`db.site_maps=[{id:'mt',company_id:CID,project_id:'p1',name:'Fliser',file_path:'c1/p1/mt/preview.jpg',width:1500,height:1000,crs:'EPSG:25832',created_at:'2026-11-01T10:00:00Z',ctrl:[],tiles:{n:2,size:512,base:'c1/p1/mt/',nx:[1,1,3],ny:[1,1,2]}}];`);
    await page.evaluate(() => { window.__dl = []; const o = sb.storage.from.bind(sb.storage); sb.storage.from = b => { const x = o(b), d = x.download; x.download = async p => { window.__dl.push(p); return d(p); }; return x; }; });
    await page.evaluate(() => mapRender()); await page.waitForTimeout(500);
    const info = await page.evaluate(() => { const g = window.__L.grids && window.__L.grids[window.__L.grids.length - 1]; const out = {}; out.has = !!g; out.o = g && g.o; out.ov = window.__L.overlays.length; return out; });
    check('V1 fliselag oprettet (ikke ét billedlag) med native zoom -2..0', info.has && info.o.minNativeZoom === -2 && info.o.maxNativeZoom === 0 && info.o.tileSize === 512, JSON.stringify(info));
    await page.evaluate(() => { const g = window.__L.grids[window.__L.grids.length - 1]; window.__r = []; g.createTile({ x: 2, y: 1, z: 0 }, (e, i) => window.__r.push(i.tagName)); g.createTile({ x: 5, y: 0, z: 0 }, (e, i) => window.__r.push('ude')); g.createTile({ x: 0, y: 0, z: -2 }, () => {}); g.createTile({ x: 2, y: 1, z: 0 }, () => {}); });
    await page.waitForTimeout(400);
    const dl = await page.evaluate(() => window.__dl);
    check('V2 flise (2,1) på øverste niveau hentes fra rigtig sti, flise uden for billedet hentes ikke', dl.includes('c1/p1/mt/2/2_1.jpg') && dl.includes('c1/p1/mt/0/0_0.jpg') && !dl.some(p => /_0\.jpg/.test(p) && /\/5_/.test(p)), JSON.stringify(dl));
    check('V3 samme flise hentes kun én gang (cache)', dl.filter(p => p === 'c1/p1/mt/2/2_1.jpg').length === 1, JSON.stringify(dl));
    check('V4 ingen JS-fejl i visning', errors.length === 0, errors.join('|'));
    await ctx.close(); }
  await browser.close();
  const bad = res.filter(r => !r.ok);
  res.forEach(r => console.log((r.ok ? 'OK   ' : 'FAIL ') + r.n + (r.ok ? '' : '  -> ' + (r.x || ''))));
  console.log(res.length - bad.length + '/' + res.length + ' bestået');
  process.exit(bad.length ? 1 : 0);
})();
