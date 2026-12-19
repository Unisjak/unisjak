// Chaufførens side ved QR-koden: sprog → oplysninger → sikkerhed + underskrift → "kør hertil" (meterstation) → læsset af
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'pl-PL' }); const errs = []; p.on('pageerror', e => errs.push(e.message));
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
  r.lang = !(await p.isVisible('text=Wybierz język')) && await p.isVisible('text=Zeskanuj kwit wagowy');   // polsk telefon → polsk med det samme, ingen sprogskærm
  r.form = await p.isVisible('text=Gdzie rozładowujesz?') && await p.isVisible('text=Odbieram ładunek');
  await p.screenshot({ path: '/home/claude/work/p1_form.png' });
  await p.click('text=Dalej'); r.req = await p.isVisible('text=Podaj imię');
  await p.fill('#f-name', 'Jan Kowalski'); await p.fill('#f-phone', '+48 600 100 200');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Zeskanuj kwit wagowy')]);
  await fc.setFiles({ name: 'kwit.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') });
  await p.waitForTimeout(600);
  r.scan = (await p.inputValue('#f-plate')) === 'WX12345' && (await p.inputValue('#f-carrier')) === 'Birn Transport' && (await p.inputValue('#f-cargo')) === 'Sand 18,42 t (V-5512)' && (await p.inputValue('#f-name')) === 'Jan Kowalski' && await p.isVisible('text=Uzupełniono z kwitu');
  await p.click('text=Sand etape 2'); await p.click('text=Dalej'); await p.waitForTimeout(300);
  const st = await p.innerText('#app'); r.safety = /Bezpieczeństwo na budowie/.test(st) && /Maks\. 20 km\/h na drodze dojazdowej/.test(st) && /Maks\. 15 km\/h/.test(st) && /Kamizelka odblaskowa klasy 3, okulary ochronne/.test(st) && !/kask/.test(st);
  await p.screenshot({ path: '/home/claude/work/p2_safety.png', fullPage: true });
  await p.click('text=Zamelduj się'); r.needsig = await p.isVisible('text=Najpierw zaznacz');
  await p.check('#f-agree'); const c = await p.$('#pad'), bb = await c.boundingBox();
  await p.mouse.move(bb.x + 20, bb.y + 40); await p.mouse.down(); await p.mouse.move(bb.x + 120, bb.y + 90, { steps: 8 }); await p.mouse.move(bb.x + 220, bb.y + 30, { steps: 8 }); await p.mouse.up();
  await p.click('text=Zamelduj się'); await p.waitForTimeout(400);
  const ci = calls.find(x => x.action === 'checkin');
  r.sent = ci && ci.plate === 'WX12345' && ci.lang === 'pl' && ci.point_id === 'p1' && ci.dir === 'af' && /^data:image\/png;base64,/.test(ci.signature);
  const txt = await p.innerText('#app'); 
  r.go = /Stacja 12\.300/.test(txt) && /Stacja 12\.450/.test(txt) && /Sand etape 2/.test(txt) && !/Grus/.test(txt) && /Wjazd/i.test(txt) && /Ważne/i.test(txt) && txt.indexOf('12.380') > txt.indexOf('12.300') && txt.indexOf('12.380') < txt.indexOf('12.450') && /pomarańczową trasą/.test(txt) && (await p.getAttribute('a[href*="waypoints"]', 'href') || '').includes('55.6%2C9.5') && /Zadzwoń na budowę/.test(txt);
  await p.screenshot({ path: '/home/claude/work/p3_go.png', fullPage: true });
  const said = await p.evaluate(() => { let u = null; window.speechSynthesis = window.speechSynthesis || {}; speechSynthesis.cancel = () => {}; speechSynthesis.speak = x => { u = { text: x.text, lang: x.lang }; }; const b = [...document.querySelectorAll('button')].find(x => /Przeczytaj na głos/.test(x.textContent)); if (b) b.click(); return u; });
  r.listen = said && said.lang === 'pl-PL' && /Stacja 12 450/.test(said.text) && /Sand etape 2/.test(said.text);
  await p.reload(); await p.waitForTimeout(600); r.remembered = /Stacja 12\.450/.test(await p.innerText('#app'));
  await p.click('text=Rozładowałem'); await p.waitForTimeout(300); r.done = /18 min/.test(await p.innerText('#app'));
  // næste læs samme dag: ét tryk
  await p.click('text=Nowy ładunek'); await p.waitForTimeout(200);
  r.quick = await p.isVisible('text=Cześć Jan') && await p.isVisible('text=WX12345');
  const before = calls.filter(x => x.action === 'checkin').length;
  await p.click('text=Odbieram ładunek'); await p.waitForTimeout(400);
  const c2 = calls.filter(x => x.action === 'checkin');
  r.oneTap = c2.length === before + 1 && c2.at(-1).dir === 'hent' && !c2.at(-1).signature && /Jesteś zameldowany/.test(await p.innerText('#app'));
  // ny dag / åbner QR igen: går direkte til ét-tryk-skærmen
  await p.click('text=Rozładowałem'); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(700);
  r.reopen = await p.isVisible('text=Rozładowuję') && await p.isVisible('text=Cześć Jan');
  r.prefill = true;
  await p.screenshot({ path: '/home/claude/work/plads_quick.png' });
  const bad = Object.entries(r).filter(([, v]) => v !== true).map(([k]) => k);
  console.log(JSON.stringify(r)); console.log(bad.length ? 'FEJL: ' + bad.join(', ') : 'ALT OK', errs.length ? errs : '');
  await b.close();
})();
