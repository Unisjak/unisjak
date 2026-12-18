// Dagsrute: flere sager på én dag (Hvem er hvor) + Min dag for medarbejderen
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
    S.profile = { ...(S.profile || {}), role: 'admin', company_id: 'c1', id: 'u1', full_name: 'Morten' }; S.company = { name: 'Testbyg', modules: { hvh: true } };
    document.body.insertAdjacentHTML('beforeend', '<div id="hvh-root-pc"></div><div id="share-body"></div><div id="modal-share" class="hidden"></div><div id="wc-root-pc"></div>');
    S.profiles = [{ id: 'u1', company_id: 'c1', full_name: 'Morten Admin', role: 'admin', active: true }, { id: 'u2', company_id: 'c1', full_name: 'Tømrer Tom', role: 'svend', title: 'Tømrer', active: true }, { id: 'u3', company_id: 'c1', full_name: 'Murer Mads', role: 'svend', title: 'Murer', active: true }];
    const T = whToday();
    S.projects = [{ id: 'A', name: 'Jensen', status: 'aktiv', company_id: 'c1', lat: 56.00, lng: 10.00, address: 'Vej 1' }, { id: 'B', name: 'Hansen', status: 'aktiv', company_id: 'c1', lat: 56.30, lng: 10.00 }, { id: 'C', name: 'Larsen', status: 'aktiv', company_id: 'c1', lat: 56.05, lng: 10.00 }, { id: 'D', name: 'Uden adresse', status: 'aktiv', company_id: 'c1' }];
    WH.cust = []; WH.res = []; WH.loaded = true; WH.act = [];
    WH.bk = [{ id: 'b1', company_id: 'c1', project_id: 'A', user_id: 'u2', d_from: T, d_to: '9999-12-31' }, { id: 'b2', company_id: 'c1', project_id: 'A', user_id: 'u3', d_from: T, d_to: T }];
    WH.st = [{ id: 's1', company_id: 'c1', project_id: 'A', user_id: 'u2', work_date: T, seq: 1, t_from: '07:00:00', t_to: '11:00:00' }, { id: 's2', company_id: 'c1', project_id: 'B', user_id: 'u2', work_date: T, seq: 2, t_from: '10:30:00', t_to: null }];
    // dagen og "hvor er han"
    r.day = whDay('u', 'u2', T).map(x => x.project_id).join() === 'A,B' && whAt('u', 'u2', T)._route === 2 && whAt('u', 'u3', T).project_id === 'A';
    const h = whTodayHtml(); r.todayBoth = (h.match(/Tømrer Tom/g) || []).length >= 2 && /1\/2 · 07:00–11:00/.test(h) && /2\/2 · 10:30/.test(h) && /data-act="wh-route"/.test(h);
    r.warnOverlap = [...whWarns(T).values()].flat().some(t => /Kun|overlapper/.test(t));
    // optimering: A (fast), B langt væk, C tæt på → A, C, B
    r.opt = whOptimize([{ project_id: 'A' }, { project_id: 'B' }, { project_id: 'C' }]).map(x => x.project_id).join() === 'A,C,B';
    const tm = whSuggestTimes([{ project_id: 'A' }, { project_id: 'C' }, { project_id: 'B' }]); r.times = tm[0].t_from === '07:00' && tm.every(x => x.t_to > x.t_from) && tm[1].t_from >= tm[0].t_to;
    // rute-ark
    whRouteOpen('u2', T); let sh = $('share-body').innerHTML; r.sheet = /Dagsrute/.test(sh) && /Gem rute/.test(sh) && /Fjern ruten/.test(sh) && /km/.test(sh) && /Larsen/.test(sh);
    whAct('wh-rt-add', { p: 'C' }); r.added = WH.rt.stops.length === 3; sh = $('share-body').innerHTML; r.optBtn = /sparer/.test(sh);
    whAct('wh-rt-opt', {}); r.optApplied = WH.rt.stops.map(x => x.project_id).join() === 'A,C,B';
    whAct('wh-rt-mv', { i: 2, n: -1 }); r.moveUp = WH.rt.stops[1].project_id === 'B'; whAct('wh-rt-rm', { i: 1 }); r.rm = WH.rt.stops.length === 2;
    const calls = []; sb.rpc = async (n, a) => { calls.push([n, a]); return { data: 2, error: null }; }; whReload = async () => {};
    await whRouteSave(false); r.save = calls.length === 1 && calls[0][0] === 'wh_day_set' && calls[0][1].p_user === 'u2' && calls[0][1].p_stops.length === 2 && calls[0][1].p_stops[0].t_from === '07:00';
    calls.length = 0; whRouteOpen('u2', T); await whRouteSave(true); r.clear = calls[0][1].p_stops.length === 0;
    // ekstra besøg fra sagen: bedste person øverst
    whAddAct('C', T); whAct('wh-per', { per: 'stop' }); sh = $('share-body').innerHTML; r.stopMode = /Ekstra besøg/.test(sh) && /Bedst/.test(sh) && /km herfra/.test(sh);
    r.bestFirst = sh.indexOf('Morten Admin') < sh.indexOf('Murer Mads');   // ledig først
    whAct('wh-tog', { k: 'u', id: 'u3' }); calls.length = 0; await whSave(); r.stopSave = calls.length === 1 && calls[0][0] === 'wh_day_set' && calls[0][1].p_stops.map(x => x.project_id).join() === 'A,C';
    // træk Mads (ingen rute) til en anden sag: spørg
    WH.dragAsk = true; await whMoveTo('u', 'u3', T, 'p:B'); WH.dragAsk = false; sh = $('share-body').innerHTML; r.ask = /Ekstra besøg i dag/.test(sh) && /Flyt ham helt over/.test(sh);
    calls.length = 0; whAct('wh-stop-add', {}); await new Promise(x => setTimeout(x, 50)); r.askAdd = calls.length === 1 && calls[0][1].p_stops.map(x => x.project_id).join() === 'A,B';
    // træk Tom (har rute): åbner ruten med sagen
    await whMoveTo('u', 'u2', T, 'p:C'); r.dragRoute = WH.rt && WH.rt.stops.map(x => x.project_id).join() === 'A,B,C';
    // uge-skema
    WH.view = 'week'; WH.wmode = 'skema'; const w = whWeekHtml(); r.week = /2 sager/.test(w) && /Jensen → Hansen/.test(w);
    // Min dag
    S.profile.id = 'u2'; window.myId = () => 'u2';
    MD.st = WH.st.filter(x => x.user_id === 'u2'); MD.bk = []; MD.loaded = true;
    const md = mdHtml(); r.myday = /Min dag/.test(md) && /Jensen/.test(md) && /Hansen/.test(md) && /md-onway/.test(md) && /md-timer/.test(md) && /google.com\/maps/.test(md);
    wcRender(); r.inWc = /Min dag/.test($('wc-root-pc').innerHTML);
    S.company.modules.hvh = false; r.offHidden = mdHtml() === '';
    return r;
  });
  const bad = Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
