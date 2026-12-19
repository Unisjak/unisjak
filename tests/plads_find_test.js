// Intern kørsel: find vej på pladsen uden indtjek (dansk): sprog → oplysninger → sikkerhed + underskrift → "kør hertil" (meterstation) → læsset af
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'da-DK' }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const calls = []; let signed = false;
  await p.route('**/*', async route => { const u = route.request().url();
    if (u.includes('/vendor/tailwind/')) return route.fulfill({ body: fs.readFileSync(__dirname + '/../vendor/tailwind/tailwindcss.js'), contentType: 'text/javascript' });
    if (u.startsWith('https://unisjak.test/plads')) return route.fulfill({ body: fs.readFileSync(__dirname + '/../plads.html'), contentType: 'text/html' });
    if (u.includes('/.netlify/functions/gate')) { const body = JSON.parse(route.request().postData()); calls.push(body);
      if (body.action === 'info') return route.fulfill({ json: { ok: true, lang: body.lang, speed: 15, ppe: ['vest3', 'glasses'], site: 'E45 Etape 2', company: 'Munck', note: body.lang === 'pl' ? 'Maks. 20 km/h na drodze dojazdowej' : 'Max 20 km/t', phone: '+4512345678', signed: signed, points: [{ id: 'in1', kind: 'indkorsel', name: 'Indkørsel nord', station: '12.300', lat: 55.5, lng: 9.4, note: 'Ved containeren', photo: null, via: [[55.6, 9.5]], route: [] }, { id: 'i1', kind: 'info', name: 'Drej til højre ad rampen', station: '12.380', lat: 55.501, lng: 9.401, note: '', photo: null }, { id: 'p1', kind: 'aflaes', name: 'Sand etape 2', station: '12.450', lat: 55.502, lng: 9.402, note: 'Bak ind fra venstre', photo: null, route: [[55.5, 9.4], [55.501, 9.401], [55.502, 9.402]] }, { id: 'p2', kind: 'aflaes', name: 'Grus', station: '13.100', lat: null, lng: null, note: '', photo: null }] } });
      if (body.action === 'checkin') { signed = true; return route.fulfill({ json: { ok: true, id: 'c' + calls.length, secret: 's'.repeat(32), signed_now: !!body.signature } }); }
      if (body.action === 'scan') return route.fulfill({ json: { ok: true, plate: 'WX12345', carrier: 'Birn Transport', material: 'Sand', tons: 18.42, ticket_no: 'V-5512' } });
      if (body.action === 'done') return route.fulfill({ json: { ok: true, minutes: 18 } });
    }
    return route.abort(); });
  await p.goto('https://unisjak.test/plads?t=' + 'a'.repeat(32)); await p.waitForTimeout(800);
  const r = {};
  // uden login/indtjek: find vej på pladsen
  r.btn = await p.isVisible('text=Find vej på pladsen');
  await p.click('text=Find vej på pladsen'); await p.waitForTimeout(200);
  let txt = await p.innerText('#app');
  r.list = /Intern kørsel: vælg hvor du skal hen/.test(txt) && /Station 12\.300/.test(txt) && /Station 12\.450/.test(txt) && /Station 13\.100/.test(txt) && !/Drej til højre ad rampen/.test(txt);
  await p.screenshot({ path: '/home/claude/work/find_list.png' });
  await p.click('text=Sand etape 2'); await p.waitForTimeout(300); txt = await p.innerText('#app');
  r.guide = /Station 12\.450/.test(txt) && /Sand etape 2/.test(txt) && /Bak ind fra venstre/.test(txt) && /Drej til højre ad rampen/.test(txt) && /Navigér/.test(txt) && /Følg den orange rute/.test(txt) && /Ring til pladsen/.test(txt) && !/Station 13\.100/.test(txt);
  r.noCheckin = !calls.some(x => x.action === 'checkin');
  await p.screenshot({ path: '/home/claude/work/find_guide.png', fullPage: true });
  await p.click('text=Tilbage'); await p.waitForTimeout(200); r.back = await p.isVisible('text=Intern kørsel: vælg hvor du skal hen');
  await p.click('text=Tilbage'); await p.waitForTimeout(200); r.back2 = await p.isVisible('text=Scan vejeseddel');
  const bad = Object.entries(r).filter(([, v]) => v !== true).map(([k]) => k);
  console.log(JSON.stringify(r)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
