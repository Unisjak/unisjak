// Kørselsordrer, følgeseddel, service/syn og CO2
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(1500);
  const o = await p.evaluate(async () => {
    const r = {}; window.show = () => {}; const T = whToday();
    S.profile = { ...(S.profile || {}), role: 'admin', company_id: 'V1', id: 'u1' }; S.session = { user: { id: 'u1' } };
    S.company = { name: 'Torben', modules: { hvh: true, vognmand: true }, haul_cfg: {}, tacho_token: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' };
    document.body.insertAdjacentHTML('beforeend', '<div id="share-body"></div><div id="modal-share" class="hidden"></div>');
    S.profiles = [{ id: 'u2', company_id: 'V1', full_name: 'Carl', role: 'svend', active: true }];
    S.projects = [{ id: 'P1', name: 'E45', status: 'aktiv', company_id: 'M1', customer_id: 'K1', lat: 55.5, lng: 9.5 }];
    WH.cust = [{ id: 'K1', name: 'Munck' }]; WH.bk = []; WH.st = []; WH.tk = []; WH.loaded = true; WH.act = [];
    WH.res = [{ id: 'L1', company_id: 'V1', name: 'Scania', kind: 'lastbil', active: true, driver_id: 'u2', fuel_l100: 40, syn_date: fmtDate(addDays(new Date(), 5)), service_date: fmtDate(addDays(new Date(), -2)), service_note: 'Dæk' }, { id: 'L2', company_id: 'V1', name: 'Volvo', kind: 'lastbil', active: true }];
    const calls = [];
    const order = { id: 'O1', order_no: 7, orderer_company_id: 'M1', orderer_name: 'Munck', hauler_company_id: 'V1', hauler_name: 'Torben', project_id: 'P1', project_name: 'E45', project_address: 'Kolding', work_date: T, t_from: '07:00:00', material: 'Stabilgrus', load_from: 'Ølsted', qty: 8, unit: 'laes', trucks: 2, note: 'Ring ved ankomst', status: 'ny', loads_done: 3, tons: 55.2, trucks_planned: 0 };
    sb.rpc = async (n, a) => { calls.push([n, a]); if (n === 'haul_orders_list') return { data: [order], error: null }; if (n === 'haul_partners') return { data: [{ company_id: 'V1', name: 'Torben' }], error: null }; if (n === 'haul_receipt_add') return { data: { id: 'R1', receipt_no: 12 }, error: null }; return { data: null, error: null }; };
    await koOpen('hauler'); let h = $('share-body').innerHTML;
    r.list = /Kørselsordrer/.test(h) && /#7/.test(h) && /8 læs Stabilgrus/.test(h) && /2 biler/.test(h) && /Accepter/.test(h) && /3 af 8 læs kørt/.test(h) && /55,2 t/.test(h) && /Ny ordre/.test(h);
    whReload = async () => {};
    KO.rows[0].status = 'accepteret'; koPlanOpen('O1'); h = $('share-body').innerHTML; r.planUi = /Planlæg #7/.test(h) && /Scania/.test(h) && KO.plan.pick.size === 2;
    calls.length = 0; await koPlanSave();
    const sets = calls.filter(c => c[0] === 'wh_day_set_r'); r.plan = sets.length === 2 && sets[0][1].p_stops[0].order_id === 'O1' && sets[0][1].p_stops[0].loads_plan === 4 && sets[0][1].p_stops[0].material === 'Stabilgrus' && calls.some(c => c[0] === 'haul_order_status' && c[1].p_status === 'planlagt');
    // kundens bestilling
    S.profile.company_id = 'M1'; S.company.modules = { hvh: true }; S.projects[0].company_id = 'M1';
    await koNew('orderer'); await koPickProject('P1'); KO.f.qty = '6'; KO.f.material = 'Bundsand'; calls.length = 0; await koSave();
    const c = calls.find(x => x[0] === 'haul_order_create'); r.order = c && c[1].p_hauler === 'V1' && c[1].p_qty === 6 && c[1].p_project === 'P1';
    S.profile.company_id = 'V1'; S.company.modules = { hvh: true, vognmand: true };
    // service/syn
    r.due = /Syn/.test(vmDueHtml()) && /Service overskredet/.test(vmDueHtml()) && /Dæk/.test(vmDueHtml());
    VM.tab = 'biler'; h = vmHtml(); r.truckFields = /Forbrug l\/100 km/.test(h) && /Næste syn/.test(h) && /value="40"/.test(h);
    // CO2 i måned
    const q = rows => { const ob = { select: () => ob, not: () => ob, gte: () => ob, lte: () => ob, limit: () => Promise.resolve({ data: rows, error: null }) }; return ob; };
    sb.from = t => t === 'wh_stops' ? q([{ resource_id: 'L1', project_id: 'P1', work_date: T, loads_done: 5, wait_min: 0 }]) : t === 'tacho_days' ? q([{ user_id: 'u2', work_date: T, km: 100 }]) : q([]);
    VM.month = T.slice(0, 7); VM.tab = 'maaned'; await vmLoadMonth(); const a = VM.stats.byT.get('L1');
    r.co2 = Math.abs(a.co2 - 100 * 0.4 * 2.66) < 0.01 && Math.abs(VM.stats.byC.get('K1').co2 - 106.4) < 0.01 && /CO2-rapport/.test(vmHtml());
    // følgeseddel
    MD.st = [{ id: 'S1', resource_id: 'L1', project_id: 'P1', work_date: T, seq: 1, loads_done: 5, material: 'Stabilgrus', res_name: 'Scania' }]; MD.loaded = true;
    r.rcBtn = /Følgeseddel/.test(mdLoadsHtml(MD.st[0]));
    rcOpen('S1'); h = $('share-body').innerHTML; r.rcUi = /Modtagerens navn/.test(h) && /rc-pad/.test(h);
    $('rc-name').value = 'Ole fra Munck'; RC.sig = true;
    const cv = $('rc-pad'); cv.toBlob = cb => cb(new Blob(['x'], { type: 'image/png' }));
    sb.storage = { from: () => ({ upload: async () => ({ error: null }) }) }; calls.length = 0; await rcSave();
    const rc = calls.find(x => x[0] === 'haul_receipt_add'); r.rcSave = rc && rc[1].p_name === 'Ole fra Munck' && /^V1\//.test(rc[1].p_sig);
    // fartskriver-mail
    TC.days = []; TC.cards = []; r.tachoMail = /fart-aaaaaaaabbbbccccddddeeeeeeeeeeee@svar\.unisjak\.dk/.test(tcHtml());
    return r;
  });
  const bad = Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
