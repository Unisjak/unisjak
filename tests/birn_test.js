// Fast kørsel for speditører (Birn for DSV/NTG): dagspris + km på fakturaen, udlandsdøgn fra førerkortet, fragtbrev/tur fra WhatsApp i Min dag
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
    S.company = { name: 'Birn Transport', modules: { hvh: true, vognmand: true, invoice: true }, haul_cfg: { country: 'DK', fuel_pct: 0, price_day: 3200, price_km: 4.5, diet_rate: 600 } };
    document.body.insertAdjacentHTML('beforeend', '<div id="share-body"></div><div id="modal-share" class="hidden"></div>');
    S.profiles = [{ id: 'u2', company_id: 'c1', full_name: 'Carl', role: 'svend', active: true }];
    S.projects = [{ id: 'D', name: 'DSV – fast kørsel', status: 'aktiv', company_id: 'c1', customer_id: 'K1' }];
    WH.cust = [{ id: 'K1', name: 'DSV' }]; WH.bk = []; WH.loaded = true; WH.act = []; WH.st = []; WH.tk = [];
    WH.res = [{ id: 'L1', company_id: 'c1', name: 'Volvo FH', kind: 'lastbil', active: true, driver_id: 'u2', plate: 'AB12345' }];
    // 1) tachograf: lande pr. dag → udlandsdøgn
    const days = tachoDays({ records: [{ day: Date.UTC(2026, 11, 14) / 1000, km: 610, ch: [{ t: 300, a: 'D' }, { t: 900, a: 'R' }] }], places: [{ t: Date.UTC(2026, 11, 14, 5) / 1000, ty: 0, cc: 'DK' }, { t: Date.UTC(2026, 11, 14, 15) / 1000, ty: 1, cc: 'DE' }] });
    r.countries = days.length === 1 && JSON.stringify(days[0].countries) === '["DK","DE"]';
    // 2) faktura: lastbilen står fast på DSV-sagen → dage fra førerkortet × dagspris + km × km-pris
    const q = rows => { const o = { select: () => o, eq: () => o, not: () => o, in: () => o, gte: () => o, lte: () => o, order: () => o, limit: () => Promise.resolve({ data: rows, error: null }) }; return o; };
    sb.from = t => t === 'wh_bookings' ? q([{ resource_id: 'L1', d_from: '2026-12-01', d_to: '2099-12-31' }]) : t === 'tacho_days' ? q([{ user_id: 'u2', work_date: '2026-12-14', km: 610 }, { user_id: 'u2', work_date: '2026-12-15', km: 480 }]) : q([]);
    const lines = []; await vmInvoiceLines({ project_id: 'D', period_from: '2026-12-01', period_to: '2026-12-31' }, [], [], lines);
    const day = lines.find(l => l.vm === 'dag'), km = lines.find(l => l.vm === 'km');
    r.dayPrice = day && day.qty === 2 && day.unit_price === 3200 && /AB12345/.test(day.text);
    r.kmPrice = km && Math.abs(km.qty - 1090) < 0.01 && km.unit_price === 4.5;
    r.dbg = JSON.stringify(lines.map(l => [l.text, l.qty, l.unit_price]));
    // 3) måned: udlandsdøgn og diæter pr. chauffør
    sb.from = t => t === 'tacho_days' ? q([{ user_id: 'u2', card_no: 'X', work_date: '2026-12-14', km: 610, drive_min: 500, work_min: 60, avail_min: 0, countries: ['DK', 'DE'] }, { user_id: 'u2', card_no: 'X', work_date: '2026-12-15', km: 480, drive_min: 400, work_min: 30, avail_min: 0, countries: ['DK'] }]) : q([]);
    VM.month = '2026-12'; VM.tab = 'maaned'; await vmLoadMonth(); const mh = vmHtml();
    r.abroad = /Pr. chauffør/.test(mh) && /Carl/.test(mh) && /600,00/.test(mh) && /data-act="vm-docs"/.test(mh);
    // 4) Min dag: chaufføren ser sin faste lastbil og knapperne til tur/fragtbrev
    S.profile.id = 'u2'; S.session = { user: { id: 'u2' } }; window.mdOn = () => true;
    MD.st = []; MD.loaded = true; MD.trucks = [{ id: 'L1', name: 'Volvo FH', plate: 'AB12345' }]; MD.bk = [{ project_id: 'D', resource_id: 'L1', d_from: '2026-01-01', d_to: '2099-12-31' }];
    MD.docs = [{ id: 'd1', resource_id: 'L1', project_id: 'D', work_date: fmtDate(new Date()), kind: 'tur', ref: 'NTG-881', data: { from: 'Postnord, Taulov', to: 'Netto, Vejle', time: '06:00' }, created_by: 'u2', created_at: new Date().toISOString() }];
    const h = mdHtml(); r.myday = /Volvo FH/.test(h) && /Tur fra besked/.test(h) && /Fragtbrev/.test(h) && /Netto, Vejle/.test(h) && /Til levering/.test(h);
    // 5) tur fra WhatsApp: læs teksten og gem
    window.fetch = async (u, opt) => ({ status: 200, json: async () => ({ ok: true, doc: { ref: 'NTG-902', from: 'DSV Hedehusene', to: 'Bilka Kolding', time: '07–09', goods: '30 paller', kg: 12000 } }) });
    sb.auth = { getSession: async () => ({ data: { session: { access_token: 't' } } }) };
    let rp = null; sb.rpc = async (n, a) => { rp = [n, a]; return { data: 'new-id', error: null }; };
    mdDoc('tur', 'L1', 'D'); DOC.c.text = 'Hej, i morgen 07-09 hent hos DSV Hedehusene, lever Bilka Kolding'; await mdDocRead();
    r.read = DOC.c.f.to === 'Bilka Kolding' && DOC.c.f.ref === 'NTG-902' && /Bilka Kolding/.test($('share-body').innerHTML);
    await mdDocSave(); r.save = rp && rp[0] === 'wh_doc_add' && rp[1].p_kind === 'tur' && rp[1].p_ref === 'NTG-902' && rp[1].p_data.kg === 12000 && MD.docs[0].id === 'new-id';
    // 6) opsætning viser dagspris, km-pris og diæter
    S.profile.id = 'u1'; VM.tab = 'ops'; const oh = vmHtml(); r.ops = /Fast kørsel: pr. dag/.test(oh) && /Pr. kørt km/.test(oh) && /Udlandsdøgn/.test(oh);
    // 7) ture på mail uden lastbil: vises i I dag med adressen og kan gives til en lastbil
    S.company.tacho_token = '11111111-2222-3333-4444-555555555555'; WH.bk = [{ project_id: 'D', resource_id: 'L1', d_from: '2026-01-01', d_to: '2099-12-31' }];
    VM.mail = [{ id: 'm1', work_date: whToday(), kind: 'tur', ref: 'NTG-77', data: { from: 'DSV', to: 'Bilka', mail_from: 'dispo@ntg.com' } }]; VM.tab = 'idag';
    const ih = vmHtml(); r.mailList = /Ture på mail uden lastbil/.test(ih) && /NTG-77/.test(ih) && /tur-11111111222233334444555555555555@svar\.unisjak\.dk/.test(ih);
    const calls = []; sb.rpc = async (n, a) => { calls.push([n, a]); return { data: 'x', error: null }; };
    await vmMailAssign('m1', 'L1'); r.assign = calls[0][0] === 'wh_doc_add' && calls[0][1].p_res === 'L1' && calls[0][1].p_project === 'D' && calls[1][0] === 'wh_doc_del' && VM.mail.length === 0;
    return r;
  });
  const bad = Object.entries(o).filter(([k, v]) => k !== 'dbg' && v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
