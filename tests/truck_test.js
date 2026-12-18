// Vognmand: lastbiler med ture (læssested, materiale, læs), fører følger lastbilen, læs-tæller i Min dag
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
    S.profile = { ...(S.profile || {}), role: 'admin', company_id: 'c1', id: 'u1', full_name: 'Torben' }; S.company = { name: 'Vognmand', modules: { hvh: true } };
    document.body.insertAdjacentHTML('beforeend', '<div id="hvh-root-pc"></div><div id="share-body"></div><div id="modal-share" class="hidden"></div><div id="wc-root-pc"></div><input id="wh-mn">');
    S.profiles = [{ id: 'u1', company_id: 'c1', full_name: 'Torben Leder', role: 'admin', active: true }, { id: 'u2', company_id: 'c1', full_name: 'Chauffør Carl', role: 'svend', title: 'Chauffør', active: true }];
    const T = whToday();
    S.projects = [{ id: 'A', name: 'E45 Kolding', status: 'aktiv', company_id: 'c1', lat: 55.5, lng: 9.5 }, { id: 'B', name: 'Villa Hansen', status: 'aktiv', company_id: 'c1', lat: 55.6, lng: 9.6 }];
    WH.cust = []; WH.act = []; WH.loaded = true;
    WH.res = [{ id: 'L1', company_id: 'c1', name: 'Scania 8x4', kind: 'lastbil', active: true, driver_id: 'u2' }, { id: 'M1', company_id: 'c1', name: 'Gravko 22 t', kind: 'maskine', active: true }];
    WH.bk = [{ id: 'b1', company_id: 'c1', project_id: 'A', user_id: 'u2', d_from: T, d_to: '9999-12-31' }, { id: 'b2', company_id: 'c1', project_id: 'A', resource_id: 'L1', d_from: T, d_to: '9999-12-31' }];
    WH.st = [{ id: 't1', company_id: 'c1', project_id: 'A', user_id: null, resource_id: 'L1', work_date: T, seq: 1, t_from: '06:00:00', load_from: 'Grusgrav Ølsted', material: 'Stabilgrus', loads_plan: 8, loads_done: 3, unit: 'laes' },
             { id: 't2', company_id: 'c1', project_id: 'B', user_id: null, resource_id: 'L1', work_date: T, seq: 2, material: 'Jord', loads_plan: 2, loads_done: 0, unit: 'time' }];
    // lastbilen og føreren følger samme ture
    r.truckDay = whDay('r', 'L1', T).map(x => x.project_id).join() === 'A,B' && whDay('r', 'L1', T)[0].loads_plan === 8;
    r.driverFollows = whDay('u', 'u2', T).map(x => x.project_id).join() === 'A,B' && whDay('u', 'u2', T)[0].src[0] === 'r';
    r.icon = whKIcon('r', 'L1') === 'fa-truck' && whKIcon('r', 'M1') === 'fa-tractor';
    const h = whTodayHtml(); r.today = /3\/8 læs/.test(h) && /fa-truck/.test(h) && (h.match(/Chauffør Carl/g) || []).length >= 2 && (h.match(/Scania 8x4/g) || []).length >= 2;
    // ruteark for lastbil (åbnes også fra føreren)
    whRouteOpen('u2', T); r.openTruck = WH.rt.k === 'r' && WH.rt.uid === 'L1';
    let sh = $('share-body').innerHTML; r.sheet = /Dagens ture/.test(sh) && /Hent fra/.test(sh) && /Grusgrav Ølsted/.test(sh) && /Afregnes pr/.test(sh) && /10 læs/.test(sh) && /3 læs kørt/.test(sh) && /følger turene/.test(sh);
    whAct('wh-rt-unit', { i: 1, v: 'ton' }); r.unit = WH.rt.stops[1].unit === 'ton' && /placeholder="ton"/.test($('share-body').innerHTML);
    const calls = []; sb.rpc = async (n, a) => { calls.push([n, a]); return { data: n === 'wh_stop_load' ? 4 : 2, error: null }; }; whReload = async () => {};
    await whRouteSave(false); r.save = calls[0][0] === 'wh_day_set_r' && calls[0][1].p_res === 'L1' && calls[0][1].p_stops[0].load_from === 'Grusgrav Ølsted' && calls[0][1].p_stops[0].loads_done === 3 && calls[0][1].p_stops[1].unit === 'ton';
    // ekstra tur fra sagen: lastbiler vises
    whAddAct('B', T); whAct('wh-per', { per: 'stop' }); sh = $('share-body').innerHTML; r.stopTrucks = /Lastbiler/.test(sh) && /Scania 8x4/.test(sh) && !/Gravko/.test(sh);
    // maskine-type skift + ny lastbil
    WH.mk = 'lastbil'; r.mkHtml = /Ny lastbil/.test(whMachHtml()) && /data-act="wh-kind"/.test(whMachHtml());
    // advarsel: lastbil uden fører
    WH.res[0].driver_id = null; r.warnNoDriver = [...whWarns(T).values()].flat().some(t => /Ingen fast fører/.test(t)); WH.res[0].driver_id = 'u2';
    // Min dag for chaufføren
    window.myId = () => 'u2'; S.profile.id = 'u2';
    MD.st = WH.st.map(x => Object.assign({ res_name: 'Scania 8x4' }, x)); MD.bk = []; MD.loaded = true;
    const md = mdHtml(); r.myday = /Scania 8x4/.test(md) && /Stabilgrus/.test(md) && /hent i Grusgrav Ølsted/.test(md) && /\+1 læs/.test(md) && /af 8/.test(md);
    calls.length = 0; await mdLoadCount('t1', 1); r.load = calls[0][0] === 'wh_stop_load' && MD.st.find(x => x.id === 't1').loads_done === 4;
    return r;
  });
  const bad = Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
