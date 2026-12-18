// Fartskriver: syntetisk førerkort-DDD (EU-format) → dage → timer fordelt på turene; ventetid
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];

function ddd() {   // [FID][type][len][data] … med identifikation og cyklisk aktivitetsbuffer (den nyeste post går hen over enden)
  const blk = (fid, data) => { const h = Buffer.alloc(5); h.writeUInt16BE(fid, 0); h[2] = 0; h.writeUInt16BE(data.length, 3); return Buffer.concat([h, data]); };
  const id = Buffer.alloc(143, 0x20); id[0] = 0x0D; id.write('DK123456789012', 1, 'latin1'); id[65] = 1; id.write('Jensen', 66, 'latin1'); id[101] = 1; id.write('Carl', 102, 'latin1');
  const v = (p, a, t) => (p << 13) | (a << 11) | t, rec = (prev, dateUtc, km, ch) => { const b = Buffer.alloc(12 + ch.length * 2); b.writeUInt16BE(prev, 0); b.writeUInt16BE(b.length, 2); b.writeUInt32BE(dateUtc, 4); b.writeUInt16BE(km, 10); ch.forEach((c, i) => b.writeUInt16BE(c, 12 + i * 2)); return b; };
  const d1 = Date.UTC(2026, 11, 15) / 1000, d2 = Date.UTC(2026, 11, 16) / 1000;
  const r1 = rec(0, d1, 412, [v(0, 0, 0), v(0, 2, 290), v(0, 3, 300), v(0, 0, 480), v(0, 3, 525), v(0, 2, 660), v(0, 0, 850)]);
  const r2 = rec(r1.length, d2, 233, [v(0, 0, 0), v(0, 3, 360), v(0, 0, 600), v(0, 2, 630), v(0, 0, 780)]);
  const L = 80, buf = Buffer.alloc(L), o1 = 40, o2 = o1 + r1.length;
  r1.copy(buf, o1); for (let i = 0; i < r2.length; i++) buf[(o2 + i) % L] = r2[i];
  const act = Buffer.alloc(4); act.writeUInt16BE(o1, 0); act.writeUInt16BE(o2 % L, 2);
  return Buffer.concat([blk(0x0002, Buffer.alloc(25)), blk(0x0520, id), blk(0x0504, Buffer.concat([act, buf]))]).toString('base64');
}
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(1500);
  const o = await p.evaluate(async (b64) => {
    const r = {}; window.show = () => {};
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const P = tachoParse(bin.buffer); r.card = P.card_no === 'DK123456789012' && P.name === 'Carl Jensen' && P.records.length === 2;
    const D = tachoDays(P); const d1 = D.find(x => x.work_date === '2026-12-15'), d2 = D.find(x => x.work_date === '2026-12-16');
    r.days = D.length === 2 && !!d1 && !!d2;
    r.d1 = tcHm(d1.first_at) === '05:50' && tcHm(d1.last_at) === '15:10' && d1.drive_min === 315 && d1.work_min === 200 && d1.break_min === 45 && d1.km === 412;
    r.d2 = tcHm(d2.first_at) === '07:00' && tcHm(d2.last_at) === '14:00' && d2.break_min === 30 && d2.drive_min === 240;
    r.dbg = JSON.stringify({ f: tcHm(d1.first_at), l: tcHm(d1.last_at), dr: d1.drive_min, w: d1.work_min, b: d1.break_min });
    // fordeling på turene ud fra vejesedlernes tidspunkter
    S.profile = { ...(S.profile || {}), role: 'admin', company_id: 'c1', id: 'u1' }; S.company = { name: 'V', modules: { hvh: true } }; S.session = { user: { id: 'u1' } };
    document.body.insertAdjacentHTML('beforeend', '<div id="share-body"></div><div id="modal-share" class="hidden"></div>');
    S.profiles = [{ id: 'u2', company_id: 'c1', full_name: 'Carl Jensen', role: 'svend', active: true }];
    S.projects = [{ id: 'A', name: 'E45', status: 'aktiv', company_id: 'c1' }, { id: 'B', name: 'Villa', status: 'aktiv', company_id: 'c1' }];
    WH.res = [{ id: 'L1', company_id: 'c1', name: 'Scania', kind: 'lastbil', active: true, driver_id: 'u2' }]; WH.bk = []; WH.cust = []; WH.loaded = true;
    WH.st = [{ id: 's1', company_id: 'c1', project_id: 'A', resource_id: 'L1', work_date: '2026-12-15', seq: 1 }, { id: 's2', company_id: 'c1', project_id: 'B', resource_id: 'L1', work_date: '2026-12-15', seq: 2 }];
    WH.tk = [{ resource_id: 'L1', project_id: 'A', work_date: '2026-12-15', created_at: '2026-12-15T07:30:00Z' }, { resource_id: 'L1', project_id: 'B', work_date: '2026-12-15', created_at: '2026-12-15T11:00:00Z' }];
    const sp = tcSplit(d1, 'u2'); r.split = sp.length === 2 && sp[0].project_id === 'A' && whM2t(sp[0].from) === '05:50' && whM2t(sp[0].to) === '10:15' && whM2t(sp[1].to) === '15:10';
    r.splitDbg = JSON.stringify(sp.map(x => [x.project_id, whM2t(x.from), whM2t(x.to)]));
    // godkend → timer
    TC.days = [Object.assign({ id: 'td1', card_no: 'DK123456789012', user_id: 'u2' }, d1)]; TC.cards = [{ card_no: 'DK123456789012', user_id: 'u2' }];
    tcDayOpen('td1'); let h = $('share-body').innerHTML; r.dayHtml = /Godkend og lav timerne/.test(h) && /Timer fordelt på sager/.test(h);
    const ins = []; const q = (rows) => { const o = { select: () => o, eq: () => o, limit: () => Promise.resolve({ data: rows, error: null }), single: () => Promise.resolve({ data: Object.assign({}, TC.days[0], { applied_at: 'x' }), error: null }), update: () => o, insert: (x) => { ins.push(x); return { select: () => Promise.resolve({ data: x, error: null }) }; } }; return o; };
    sb.from = t => q([]); await tcApply();
    const rows = ins[0] || []; r.apply = rows.length === 2 && rows[0].start_time === '05:50' && rows[0].end_time === '10:15' && rows[0].resource_id === 'L1' && rows[0].break_minutes === 45 && rows[1].break_minutes === 0 && Math.abs(rows.reduce((a, x) => a + x.hours, 0) - (560 - 45) / 60) < 0.02;
    r.applyDbg = JSON.stringify(rows.map(x => [x.start_time, x.end_time, x.break_minutes, x.hours]));
    // alle klare dage med ét tryk
    TC.days = [Object.assign({ id: 'td1', card_no: 'DK123456789012', user_id: 'u2' }, d1), Object.assign({ id: 'td2', card_no: 'DK123456789012', user_id: 'u2' }, d2)];
    TC.cards = [{ card_no: 'DK123456789012', user_id: 'u2' }]; r.allBtn = /Lav timer for 2 dage/.test(tcHtml());
    ins.length = 0; const upd = []; const q2 = () => { const o = { select: () => o, eq: () => o, gte: () => o, lte: () => o, order: () => o, in: (k, v) => { upd.push(v); return Promise.resolve({ error: null }); }, limit: () => Promise.resolve({ data: [], error: null }), update: () => o, insert: (x) => { ins.push(x); return { select: () => Promise.resolve({ data: x, error: null }) }; } }; return o; };
    sb.from = () => q2(); window.tcLoad = async () => {}; await tcApplyAll('DK123456789012');
    r.all = (ins[0] || []).length === 2 && upd[0] && upd[0].length === 1 && /1 dag fik timer/.test(TC.msg) && /1 mangler sag/.test(TC.msg);
    r.allDbg = TC.msg;
    // ventetid
    const st = { id: 'w1', resource_id: 'L1', project_id: 'A', work_date: '2026-12-15', wait_min: 10, wait_from: new Date(Date.now() - 5 * 60000).toISOString() };
    r.wait = whWaitNow(st) === 15 && /Venter · 15 min/.test(mdWaitHtml(st)) && /Ventetid \(10 min i alt\)/.test(mdWaitHtml({ id: 'x', wait_min: 10 }));
    return r;
  }, ddd());
  const bad = Object.entries(o).filter(([k, v]) => !/Dbg|dbg/.test(k) && v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
