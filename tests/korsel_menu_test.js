// Kørsel-menu for kunder (Munck): sidemenu, Kontor Overblik, faner, pladsvejledning – med rigtige klik (Birn for DSV/NTG): dagspris + km på fakturaen, udlandsdøgn fra førerkortet, fragtbrev/tur fra WhatsApp i Min dag
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await p.goto('file:///home/claude/unisjak/index.html'); await p.waitForTimeout(1500);
  const o = await p.evaluate(async () => {
    document.head.insertAdjacentHTML('beforeend', '<style>.hidden{display:none!important}</style>');
    const r = {}; const wait = ms => new Promise(x => setTimeout(x, ms));
    S.profile = { ...(S.profile || {}), role: 'admin', company_id: 'M1', id: 'u1' }; S.session = { user: { id: 'u1' } };
    S.company = { name: 'Munck Havne og Anlæg', modules: { plan: 'komplet' } };
    S.profiles = [{ id: 'u1', company_id: 'M1', full_name: 'Morten', role: 'admin', active: true }];
    S.projects = [{ id: 'E45', name: 'Motorvejsudvidelse E45 Kolding', case_number: '6000', status: 'aktiv', company_id: 'M1', lat: 55.5, lng: 9.4 }];
    S.sharedCos = [{ company_id: 'T1', name: 'Torben Rasmussen ApS' }];
    const orders = [{ id: 'o1', order_no: 1, status: 'ny', orderer_company_id: 'M1', hauler_company_id: 'T1', hauler_name: 'Torben Rasmussen ApS', project_id: 'E45', project_name: 'E45', work_date: whToday(), unit: 'laes', qty: 8, material: 'Sand', loads_done: 2, deliver_to: 'St. 12.450 · Sand', guide_token: 'a'.repeat(32) }];
    const calls = []; sb.rpc = async (n, a) => { calls.push([n, a]);
      if (n === 'haul_orders_list') return { data: orders, error: null };
      if (n === 'haul_partners') return { data: [{ company_id: 'T1', name: 'Torben Rasmussen ApS' }], error: null };
      if (n === 'haul_site') return { data: { token: 'a'.repeat(32), points: [{ id: 'pt1', name: 'Sand etape 2', station: '12.450' }] }, error: null };
      return { data: 'new', error: null }; };
    const q = rows => { const o = { select: () => o, eq: () => o, in: () => o, gte: () => o, order: () => o, limit: () => Promise.resolve({ data: rows, error: null }), then: (a, b) => Promise.resolve({ data: rows, error: null }).then(a, b) }; return o; };
    sb.from = t => t === 'site_gates' ? q([{ project_id: 'E45', company_id: 'M1', token: 'a'.repeat(32), active: true, members: [] }]) : q([]);
    try { applyIndustry(); } catch (e) { r.applyErr = e.message; }
    // som efter login: app-skallen er synlig
    for (let e = $('pc-view-vm').parentElement; e && e !== document.body; e = e.parentElement) { e.classList.remove('hidden'); if (getComputedStyle(e).display === 'none') e.style.display = 'block'; }
    document.querySelectorAll('#login-screen, #auth-screen, #landing').forEach(e => e.style.display = 'none');
    const nav = $('pc-nav-vm'); r.navShown = !!nav && nav.style.display !== 'none' && nav.textContent.trim() === 'Kørsel';
    r.navMob = $('nav-vm') && $('nav-vm').style.display !== 'none' && /Kørsel/.test($('nav-vm').textContent);
    // Kontor Overblik
    switchPcView('overview'); await wait(400); koOvRender(); await wait(300);
    const ov = $('ko-ov'); r.ovCard = ov && !ov.classList.contains('hidden') && /Kørsel/.test(ov.textContent) && /1 åben ordre/.test(ov.textContent) && /venter på svar/.test(ov.textContent) && /Sand/.test(ov.textContent);
    // klik "Bestil kørsel" i overblikket → Kørsel-siden med formularen
    ov.querySelector('[data-act="ko-new"]').click(); await wait(600);
    let root = vmRoot(); r.fromOvToForm = S.pcView === 'vm' && /Bestil kørsel/.test(root.innerHTML) && /Lever til/.test(root.innerHTML) && /data-act="ko-tab"/.test(root.innerHTML);
    // klik menuen
    switchPcView('overview'); await wait(200); nav.click(); await wait(600); root = vmRoot();
    r.page = /Bestillinger/.test(root.innerHTML) && /Pladsvejledning/.test(root.innerHTML) && /data-act="ko-new"/.test(root.innerHTML) && /St\. 12\.450/.test(root.innerHTML) && !/data-t="biler"/.test(root.innerHTML);
    root.querySelector('[data-act="ko-tab"][data-t="plads"]').click(); await wait(400); root = vmRoot();
    r.pladsTab = /Motorvejsudvidelse E45/.test(root.innerHTML) && /Aktiv/.test(root.innerHTML);
    root.querySelector('[data-act="sp-open"]').click(); await wait(400); r.spOpens = /Pladsvejledning/.test($('share-body').innerHTML) && /Print QR-skilt/.test($('share-body').innerHTML);
    root.querySelector('[data-act="ko-tab"][data-t="best"]').click(); await wait(400); vmRoot().querySelector('[data-act="ko-new"]').click(); await wait(400);
    root = vmRoot(); r.newForm = /Bestil kørsel/.test(root.innerHTML);
    // vognmanden (Torben) har stadig "Vognmand"
    S.company = { name: 'Torben', modules: { plan: 'drift', hvh: true, vognmand: true } }; try { applyIndustry(); } catch (e) {}
    r.haulerNav = $('pc-nav-vm').textContent.trim() === 'Vognmand';
    // Standard-pakke: ingen menu
    S.company = { name: 'X', modules: { plan: 'standard' } }; try { applyIndustry(); } catch (e) {}
    r.stdNoNav = $('pc-nav-vm').style.display === 'none';
    return r;
  });
  const bad = Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  console.log(JSON.stringify(o)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
