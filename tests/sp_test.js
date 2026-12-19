// Pladsvejledning: admin opretter, vælger sjakbajs, punkter med meterstation; kun valgte ser den (Birn for DSV/NTG): dagspris + km på fakturaen, udlandsdøgn fra førerkortet, fragtbrev/tur fra WhatsApp i Min dag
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
    document.body.insertAdjacentHTML('beforeend', '<div id="share-body"></div><div id="modal-share" class="hidden"></div>');
    S.profiles = [{ id: 'u1', company_id: 'c1', full_name: 'Morten', role: 'admin', active: true }, { id: 'u2', company_id: 'c1', full_name: 'Bo Sjakbajs', role: 'svend', active: true }];
    S.projects = [{ id: 'P1', name: 'E45 Etape 2', status: 'aktiv', company_id: 'c1', lat: 55.5, lng: 9.4 }];
    const q = rows => { const o = { select: () => o, eq: () => o, in: () => o, gte: () => o, order: () => o, limit: () => Promise.resolve({ data: rows, error: null }), then: (a, b) => Promise.resolve({ data: rows, error: null }).then(a, b) }; return o; };
    let ins = null, upd = null; const gates = [];
    sb.from = t => { if (t === 'site_gates') return Object.assign(q(gates), { insert: async row => { gates.push(Object.assign({ token: 'a'.repeat(32), active: true, members: [] }, row)); return { error: null }; }, update: row => ({ eq: async () => { upd = row; Object.assign(gates[0], row); return { error: null }; } }) });
      if (t === 'site_points') return Object.assign(q(ins ? [Object.assign({ id: 'pt1', sort: 0 }, ins)] : []), { insert: async row => { ins = row; return { error: null }; } });
      if (t === 'site_checkins') return q([{ id: 'c1', driver_name: 'Jan', plate: 'WX12345', carrier: 'Birn', status: 'ankommet', arrived_at: new Date(Date.now() - 600000).toISOString(), point_id: 'pt1', signed_at: new Date().toISOString() }]);
      return q([]); };
    await spOpen('P1'); r.empty = /Opret pladsvejledning/.test($('share-body').innerHTML);
    await spCreate(); let h = $('share-body').innerHTML;
    r.admin = /Print QR-skilt/.test(h) && /Bo Sjakbajs/.test(h) && !/value="u1"/.test(h) && /Hvem kan se og redigere/.test(h) && /WX12345/.test(h);
    spPt(''); r.edit = /Meterstation/.test($('share-body').innerHTML) && SP.edit.kind === 'indkorsel';
    SP.edit.name = 'Indkørsel nord'; SP.edit.station = '12.300'; SP.edit.lat = 55.51; SP.edit.lng = 9.41; SP.edit.mode = 'via'; spPaint(); r.viaBtn = /Via \(Google\)/.test($('share-body').innerHTML) && /Tegn rute/.test($('share-body').innerHTML); SP.edit.via = [[55.6, 9.5], [55.55, 9.45]]; SP.edit.route = [[55.51, 9.41], [55.512, 9.412], [55.514, 9.415]]; await spPtSave();
    r.saved = ins && ins.station === '12.300' && ins.project_id === 'P1' && ins.company_id === 'c1' && ins.kind === 'indkorsel' && ins.via.length === 2 && ins.route.length === 3 && /St\. 12\.300/.test($('share-body').innerHTML);
    document.querySelector('.sp-mem[value="u2"]').checked = true; await spGateUpd({ members: [...document.querySelectorAll('.sp-mem:checked')].map(x => x.value) });
    r.members = upd && upd.members.length === 1 && upd.members[0] === 'u2';
    // valgt medarbejder (ikke admin): ser pladsen, men ikke medarbejdervalget
    S.profile.role = 'svend'; S.profile.id = 'u2'; spPaint(); h = $('share-body').innerHTML;
    r.member = /Print QR-skilt/.test(h) && !/Hvem kan se og redigere/.test(h) && !/Ny QR-kode/.test(h);
    SP.loaded = true; r.entry = /Pladsvejledning til chauffører/.test(spEntryHtml()) && /E45 Etape 2/.test(spEntryHtml());
    SP.gates = []; r.noEntry = spEntryHtml() === '';
    return r;
  });
  const bad = Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
