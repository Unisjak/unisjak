// Vognmand-modul: faner, land/valuta, priser, vejafgift/maut og brændstoftillæg på fakturaen
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(1500);
  const o = await p.evaluate(async () => {
    const r = {}; window.show = () => {};
    S.profile = { ...(S.profile || {}), role: 'admin', company_id: 'c1', id: 'u1' }; S.session = { user: { id: 'u1' } };
    S.company = { name: 'Torben Rasmussen', modules: { hvh: true, vognmand: true, invoice: true }, haul_cfg: { country: 'DK', fuel_pct: 10, fuel_on: { laes: true, ton: true, time: true }, price_laes: 450, price_ton: 95, price_time: 650 } };
    document.body.insertAdjacentHTML('beforeend', '<div id="share-body"></div><div id="modal-share" class="hidden"></div>');
    S.profiles = [{ id: 'u2', company_id: 'c1', full_name: 'Carl', role: 'svend', active: true }];
    const T = whToday();
    S.projects = [{ id: 'A', name: 'E45', status: 'aktiv', company_id: 'c1', customer_id: 'K1' }, { id: 'B', name: 'Villa', status: 'aktiv', company_id: 'c1' }];
    WH.cust = [{ id: 'K1', name: 'Munck' }]; WH.bk = []; WH.loaded = true; WH.act = [];
    WH.res = [{ id: 'L1', company_id: 'c1', name: 'Scania', kind: 'lastbil', active: true, driver_id: 'u2', plate: 'CX12345', toll_rate: 1.1, toll_pct: 80 }];
    WH.st = [{ id: 's1', company_id: 'c1', project_id: 'A', resource_id: 'L1', work_date: T, seq: 1, material: 'Stabilgrus', loads_plan: 8, loads_done: 3, wait_min: 20 }];
    WH.tk = [{ resource_id: 'L1', project_id: 'A', work_date: T, tons: 18.5 }];
    r.on = vmOn() === true && vmC().toll === 'Vejafgift';
    vmOpen('idag'); let h = $('share-body').innerHTML; r.today = /Vognmand/.test(h) && /Scania/.test(h) && /CX12345/.test(h) && /3 af 8 læs/.test(h) && /18,5 t/.test(h) && /20 min ventetid/.test(h);
    VM.tab = 'biler'; h = vmHtml(); r.trucks = /Vejafgift pr. km/.test(h) && /value="1,1"/.test(h) && /value="80"/.test(h);
    VM.tab = 'ops'; h = vmHtml(); r.ops = /Tyskland/.test(h) && /Brændstoftillæg/.test(h) && /value="450"/.test(h);
    let upd = null; sb.from = t => { const o = { update: x => { upd = x; return o; }, eq: () => o, select: () => o, single: () => Promise.resolve({ data: { haul_cfg: upd.haul_cfg }, error: null }) }; return o; };
await (async () => { const g = vmCfg(); g.country = 'DE'; await vmCfgSave(g); })();
    r.de = vmC().toll === 'LKW-Maut' && vmC().cur === 'EUR' && /LKW-Maut pr. km/.test((VM.tab = 'biler', vmHtml()));
    S.company.haul_cfg.country = 'DK';
    // faktura: læs + ton med standardpris, vejafgift ud fra fartskriver-km, brændstoftillæg
    const q = rows => { const o = { select: () => o, eq: () => o, not: () => o, in: () => o, gte: () => o, lte: () => o, order: () => o, limit: () => Promise.resolve({ data: rows, error: null }) }; return o; };
    sb.from = t => t === 'wh_stops' ? q([{ resource_id: 'L1', project_id: 'A', work_date: T, material: 'Stabilgrus', load_from: 'Ølsted', loads_done: 5, unit: 'laes', wait_min: 0 }, { resource_id: 'L1', project_id: 'A', work_date: T, material: 'Jord', unit: 'ton', loads_done: 1, wait_min: 0 }]) : t === 'wh_tickets' ? q(WH.tk) : t === 'tacho_days' ? q([{ user_id: 'u2', work_date: T, km: 200 }]) : q([]);
    sb.rpc = async () => ({ data: [], error: null });
    FK.cur = invNewDraft(); FK.cur.project_id = 'A'; FK.cur.opt = { timer: false, mat: false, kor: true, mh: false }; FK.cur.period_from = T; FK.cur.period_to = T; window.fkRender = () => {};
    await invBuild(); const L = FK.cur.lines;
    const laes = L.find(l => l.unit === 'læs'), ton = L.find(l => l.unit === 'ton'), toll = L.find(l => l.vm === 'toll'), fuel = L.find(l => l.vm === 'fuel');
    r.prices = laes && laes.unit_price === 450 && ton && ton.unit_price === 95;
    r.toll = toll && Math.abs(toll.qty - 160) < 0.01 && toll.unit_price === 1.1 && /Vejafgift – Scania \(CX12345\)/.test(toll.text);
    r.fuel = fuel && Math.abs(fuel.unit_price - Math.round((5 * 450 + 18.5 * 95) * 10) / 100) < 0.02;
    r.dbg = JSON.stringify(L.map(l => [l.text, l.qty, l.unit, l.unit_price]));
    // egen menu og side
    S.company.haul_cfg.country = 'DK'; WH.loaded = true; 
    $('tab-vm').classList.remove('hidden'); $('tab-vm').style.display = ''; document.querySelectorAll('[id^=tab-]').forEach(e => { if (e.id !== 'tab-vm') e.classList.add('hidden'); });
    const vr = $('vm-root-m'); vr.style.display = 'block'; Object.defineProperty(vr, 'offsetParent', { get: () => document.body });
    VM.tab = 'idag'; await vmEnter(); r.page = /data-act="vm-tab"/.test(vr.innerHTML) && /Scania/.test(vr.innerHTML) && !!$('pc-nav-vm') && !!$('nav-vm');
    sb.rpc = async () => ({ data: [], error: null }); VM.tab = 'ordrer'; await koOpen('hauler'); r.pageOrders = /data-act="vm-tab"/.test(vr.innerHTML) && /Kørselsordrer/.test(vr.innerHTML) && !/data-act="vm-open"/.test(vr.innerHTML);
    // superadmin-modul findes
    r.sa = SA_MODULES.some(x => x[0] === 'vognmand') && /data-sa-mod="vognmand" checked/.test(saModsHtml({ vognmand: true }));
    return r;
  });
  const bad = Object.entries(o).filter(([k, v]) => k !== 'dbg' && v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
