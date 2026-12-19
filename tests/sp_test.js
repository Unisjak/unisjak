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
    const click = async (sel, wait = 150) => { const el = document.querySelector(sel); if (!el) throw new Error('mangler knap: ' + sel); el.click(); await new Promise(x => setTimeout(x, wait)); };
    const html = () => $('share-body').innerHTML;
    document.body.insertAdjacentHTML('beforeend', '<button id="t-open" type="button" data-act="sp-open" data-project="P1">Pladsvejledning</button>');
    await click('#t-open'); r.empty = /Opret pladsvejledning/.test(html());
    await click('[data-act="sp-create"]'); let h = html();
    r.admin = /Print QR-skilt/.test(h) && /Bo Sjakbajs/.test(h) && !/value="u1"/.test(h) && /Hvem kan se og redigere/.test(h) && /WX12345/.test(h) && /Sikkerhed for chauffører/.test(h);
    await click('[data-act="sp-pt"][data-id=""]'); r.edit = /Meterstation/.test(html()) && SP.edit.kind === 'indkorsel';
    SP.edit.name = 'Indkørsel nord'; SP.edit.station = '12.300'; SP.edit.lat = 55.51; SP.edit.lng = 9.41; SP.edit.mode = 'via'; spPaint(); r.viaBtn = /Via \(Google\)/.test(html()) && /Tegn rute/.test(html()); SP.edit.via = [[55.6, 9.5], [55.55, 9.45]]; SP.edit.route = [[55.51, 9.41], [55.512, 9.412], [55.514, 9.415]];
    await click('[data-act="sp-pt-save"]', 300);
    r.saved = ins && ins.station === '12.300' && ins.project_id === 'P1' && ins.company_id === 'c1' && ins.kind === 'indkorsel' && ins.via.length === 2 && ins.route.length === 3 && /St\. 12\.300/.test(html());
    document.querySelector('.sp-mem[value="u2"]').checked = true; await click('[data-act="sp-members"]', 300);
    r.members = upd && upd.members && upd.members.length === 1 && upd.members[0] === 'u2';
    $('sp-speed').value = '15'; document.querySelector('.sp-ppe[value="helmet"]').checked = false; await click('[data-act="sp-safety"]', 300);
    r.safety = upd && upd.speed_kmh === 15 && upd.ppe.join() === 'vest3,shoes';
    await click('[data-act="sp-x"]'); r.close = !SP.edit;
    // valgt medarbejder (ikke admin): ser pladsen, men ikke medarbejdervalget
    S.profile.role = 'svend'; S.profile.id = 'u2'; spPaint(); h = html();
    r.member = /Print QR-skilt/.test(h) && !/Hvem kan se og redigere/.test(h) && !/Ny QR-kode/.test(h);
    SP.loaded = true; r.entry = /Pladsvejledning til chauffører/.test(spEntryHtml()) && /E45 Etape 2/.test(spEntryHtml());
    SP.gates = []; r.noEntry = spEntryHtml() === '';
    // bestil kørsel: aflæsningssted fra pladsvejledningen, til-kl. og kontakt – via rigtige klik
    S.profile.role = 'admin'; S.profile.id = 'u1'; S.company = Object.assign({}, S.company || {}, { modules: { vognmand: true, hvh: true } });
    const calls = []; sb.rpc = async (n, a) => { calls.push([n, a]);
      if (n === 'haul_partners') return { data: [{ company_id: 'H1', name: 'Torben Rasmussen ApS' }], error: null };
      if (n === 'haul_site') return { data: { token: 'a'.repeat(32), points: [{ id: 'pt9', name: 'Sand etape 2', station: '12.450' }] }, error: null };
      if (n === 'haul_orders_list') return { data: [], error: null };
      return { data: 'o1', error: null }; };
    document.body.insertAdjacentHTML('beforeend', '<button id="t-ko" type="button" data-act="ko-new" data-m="orderer">Bestil</button>');
    await click('#t-ko', 300); await koPickProject('P1'); await new Promise(x => setTimeout(x, 100));
    let fh = (vmRoot() || $('share-body')).innerHTML; r.koForm = /Lever til \(aflæsningssted\)/.test(fh) && /St\. 12\.450 · Sand etape 2/.test(fh) && /Til kl\./.test(fh) && /Kontakt på pladsen/.test(fh) && /pladsvejledningen/.test(fh);
    KO.f.point = 'pt9'; KO.f.t_to = '15:00'; KO.f.contact = '+45 12 34 56 78'; KO.f.material = 'Sand'; KO.f.qty = '8';
    await click('[data-act="ko-save"]', 300);
    const cr = calls.find(c => c[0] === 'haul_order_create'); r.koSave = cr && cr[1].p_point === 'pt9' && cr[1].p_t_to === '15:00' && cr[1].p_contact === '+45 12 34 56 78' && cr[1].p_deliver_to === null && cr[1].p_hauler === 'H1';
    const card = koCard({ id: 'o1', status: 'ny', orderer_company_id: 'c1', hauler_company_id: 'H1', project_id: 'P1', project_name: 'E45', work_date: '2026-12-21', unit: 'laes', qty: 8, material: 'Sand', deliver_to: 'St. 12.450 · Sand etape 2', t_to: '15:00:00', contact_phone: '+45 12 34 56 78', guide_token: 'a'.repeat(32), site_point_id: 'pt9' });
    r.koCard = /Lever: St\. 12\.450/.test(card) && /Til kl\. 15:00/.test(card) && /plads\?t=a{32}&amp;p=pt9|plads\?t=a{32}&p=pt9/.test(card);
    // før databaseopdateringen: bestillingen går stadig igennem, med levering/til-kl./kontakt i beskeden
    const c2 = []; sb.rpc = async (n, a) => { c2.push([n, a]); if (n === 'haul_order_create' && 'p_point' in a) return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.haul_order_create(...)' } }; if (n === 'haul_orders_list') return { data: [], error: null }; return { data: 'o2', error: null }; };
    KO.f = Object.assign({}, KO.f || {}, { mode: 'orderer', project_id: 'P1', hauler: 'H1', work_date: '2026-12-21', point: 'pt9', t_to: '15:00', contact: '12345678', note: 'Ring først', site: { points: [{ id: 'pt9', name: 'Sand etape 2', station: '12.450' }] }, unit: 'laes', trucks: 1, projs: S.projects, partners: [] });
    await koSave(); const old = c2.filter(c => c[0] === 'haul_order_create');
    r.fallback = old.length === 2 && !('p_point' in old[1][1]) && old[1][1].p_note === 'Lever: St. 12.450 · Sand etape 2 · Til kl. 15:00 · Kontakt 12345678 · Ring først';
    // adressesøgning i punkt-editoren (rigtige tastetryk og klik)
    S.profile.role = 'admin'; S.profile.id = 'u1'; S.company = { modules: { plan: 'komplet' } };
    const realFetch = window.fetch; window.fetch = async u => ({ json: async () => /dataforsyningen/.test(String(u)) ? [{ tekst: 'Kolding Åpark 1, 6000 Kolding', data: { x: 9.47, y: 55.49 } }] : [] });
    await new Promise(x => setTimeout(x, 500)); SP.loaded = false; await spOpen('P1'); await click('[data-act="sp-pt"][data-id=""]', 200);
    const qi = $('sp-q'); qi.value = 'Kolding Åpark'; qi.dispatchEvent(new Event('input')); await new Promise(x => setTimeout(x, 450));
    r.addrSug = /Kolding Åpark 1, 6000 Kolding/.test($('sp-sug').innerHTML);
    $('sp-sug').querySelector('button').click(); await new Promise(x => setTimeout(x, 200));
    r.addrPin = SP.edit.lat === 55.49 && SP.edit.lng === 9.47 && SP.edit.name === 'Kolding Åpark 1' && /Kolding Åpark 1/.test($('share-body').innerHTML);
    SP.edit.mode = 'via'; spPaint(); await new Promise(x => setTimeout(x, 100)); const q2 = $('sp-q'); q2.value = 'Kolding Åpark'; q2.dispatchEvent(new Event('input')); await new Promise(x => setTimeout(x, 450)); $('sp-sug').querySelector('button').click(); await new Promise(x => setTimeout(x, 150));
    r.addrVia = (SP.edit.via || []).length === 1 && SP.edit.via[0][0] === 55.49;
    window.fetch = realFetch; SP.edit = null;
    // send til chauffør (rigtige klik): vælg sted, nummer, WhatsApp og kopiér
    await new Promise(x => setTimeout(x, 300)); SP.loaded = false; await spOpen('P1'); SP.pts = [{ id: 'pt1', kind: 'aflaes', name: 'Sand etape 2', station: '12.450', active: true }]; spPaint();
    await click('[data-act="sp-send"]', 150); let sh = $('share-body').innerHTML;
    r.sendSheet = /Send til chauffør/.test(sh) && /Han vælger selv/.test(sh) && /St\. 12\.450 · Sand etape 2/.test(sh) && /data-act="send-sms"/.test(sh) && /data-act="send-wa"/.test(sh);
    [...$('share-body').querySelectorAll('button.chip')].find(b => /12\.450/.test(b.textContent)).click(); await new Promise(x => setTimeout(x, 100));
    $('send-phone').value = '20 30 40 50'; $('send-phone').dispatchEvent(new Event('input'));
    let opened = null; const wo = window.open; window.open = u => { opened = u; return null; };
    await click('[data-act="send-wa"]', 100); window.open = wo;
    r.sendWa = /^https:\/\/wa\.me\/4520304050\?text=/.test(opened || '') && decodeURIComponent(opened).includes('/plads?t=' + 'a'.repeat(32) + '&p=pt1') && decodeURIComponent(opened).includes('st. 12.450 Sand etape 2');
    let copied = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { copied = t; } } });
    await click('[data-act="send-copy"]', 100); r.sendCopy = copied && copied.includes('&p=pt1');
    // pakker: med i Anlæg (Muncks pakke), ikke i Standard
    S.company = { modules: { plan: 'komplet' } }; r.anlaeg = modOn('korsel') === true;
    S.company = { modules: { plan: 'standard' } }; SP.loaded = true; SP.gates = [{ project_id: 'P1', active: true }]; r.standard = modOn('korsel') === false && spEntryHtml() === '';
    S.company = { modules: { plan: 'komplet', korsel: false } }; r.saOff = modOn('korsel') === false;
    // Munck (Anlæg, ikke vognmand) på Sager-siden: klik Kørselsordrer og Pladsvejledning
    S.company = { name: 'Munck', modules: { plan: 'komplet' } }; S.profile.role = 'admin'; S.profile.id = 'u1'; S.sharedCos = [{ company_id: 'H1', name: 'Torben' }]; S.panelProject = 'P1';
    sb.rpc = async (n) => n === 'haul_orders_list' ? { data: [], error: null } : n === 'haul_partners' ? { data: [{ company_id: 'H1', name: 'Torben' }], error: null } : { data: null, error: null };
    const host = document.createElement('div'); host.id = 't-sager'; document.body.appendChild(host); host.innerHTML = sagerPageHtml();
    r.sagerBtns = !!host.querySelector('[data-act="ko-open"]') && !!host.querySelector('[data-act="sp-open"]');
    host.querySelector('[data-act="ko-open"]').click(); await new Promise(x => setTimeout(x, 300));
    const kh = ((vmRoot() && vmRoot().innerHTML) || '') + $('share-body').innerHTML; r.koOpen = /Bestil kørsel|ko-new/.test(kh);
    host.querySelector('[data-act="sp-open"]').click(); await new Promise(x => setTimeout(x, 300)); r.spFromSager = /Pladsvejledning/.test($('share-body').innerHTML);
    return r;
  });
  const bad = Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
