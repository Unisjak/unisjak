const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await (await b.newContext({ viewport: { width: 1366, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE });
    if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await page.goto('file:///home/claude/unisjak/index.html'); await page.addStyleTag({ content: CSS }); await page.waitForTimeout(200);
  await page.evaluate(() => lpGo('login')); await page.fill('#login-email', 'm@t.dk'); await page.fill('#login-password', 'testtest1'); await page.click('#btn-login'); await page.waitForTimeout(800);
  const out = await page.evaluate(async () => {
    const r = {}; const cid = S.profile.company_id;
    const mine = S.projects[0] ? S.projects[0].id : null;
    S.projects.push({ id: 'sh1', company_id: 'OWNER', name: 'Havnen', status: 'aktiv', created_at: new Date().toISOString() });
    S.sharedList = [{ project_id: 'sh1', project_name: 'Havnen', owner_company_id: 'OWNER', owner_name: 'Munck', role: 'sub', other_company_id: 'OWNER' }];
    r.shared = isSharedProj(proj('sh1')) && !isSharedProj(proj(mine)); r.own = ownCo('sh1') === 'OWNER'; r.label = /Munck/.test(projLabel(proj('sh1')));
    S.panelProject = 'sh1'; r.html = teamHtml(); r.subPanel = /Delt sag fra/.test(r.html) && /Forlad sagen/.test(r.html) && !/Afslut sag/.test(r.html) && !/Inviter underentrepren/.test(r.html);
    delete r.html;
    if (mine) { S.panelProject = mine; const h = teamHtml(); r.ownerPanel = /Inviter underentrepren/.test(h) && /Afslut sag|Genåbn sag/.test(h) && /Deltag i en sag med kode/.test(h); }
    const calls = [];
    sb.rpc = async (n, a) => { calls.push(n); if (n === 'create_project_invite') return { data: 'ABC123DEF456', error: null };
      if (n === 'preview_project_invite') return { data: a.p_code === 'GOOD' ? [{ project_name: 'Havnen', owner_name: 'Munck' }] : [], error: null };
      if (n === 'accept_project_invite') { window.__acc = a; return { data: 'sh1', error: null }; } return { data: [], error: null }; };
    await shareInvite(mine, null); r.code = /ABC123DEF456/.test(document.getElementById('share-body').innerText) && !document.getElementById('modal-share').classList.contains('hidden');
    shareJoinOpen(); document.getElementById('share-code-in').value = 'bad'; await shareJoinCheck(); r.badStays = /Skriv koden/.test(document.getElementById('share-body').innerText);
    document.getElementById('share-code-in').value = 'good'; await shareJoinCheck(); r.preview = /Havnen/.test(document.getElementById('share-body').innerText) && document.querySelectorAll('.share-pick').length > 0;
    document.querySelector('.share-pick').checked = true; await shareJoinDo(); r.accepted = window.__acc && window.__acc.p_code === 'GOOD' && window.__acc.p_users.length === 1 && calls.includes('list_shared_projects');
    S.currentProject = 'sh1'; S.extProfiles = [{ id: 'x1', full_name: 'Jes Sub', company_id: 'SUB', active: true, role: 'svend' }]; S.sharedParts = [{ project_id: 'sh1', company_id: 'SUB', user_id: 'x1' }];
    S.sharedList = [{ project_id: 'sh1', role: 'owner', other_company_id: 'SUB', owner_name: 'Daniel Madsen' }];
    r.pickCase = /Jes · Daniel Madsen/.test(caseChipsHtml(new Set(), 'x')); r.pickTask = /Jes · Daniel Madsen/.test(assignChipsHtml(new Set(), 'x', '', ''));
    S.currentProject = mine; r.pickOther = !/Jes/.test(caseChipsHtml(new Set(), 'x'));
    const pr = S.profile; S.profile = Object.assign({}, pr, { role: 'gaest', guest_kind: 'entreprenor' }); r.entrKs = hasKs() === (industry() === 'haandvaerk' && myOn('ks')); S.profile = pr;
    return r; });
  console.log(JSON.stringify(out, null, 1)); console.log('fejl', errs.join('|') || 'ingen'); await b.close(); })();
