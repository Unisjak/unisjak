const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
let FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
// udvid fake: functions.invoke + PGRST204-simulering for photo_entries
FAKE = FAKE.replace("from:qb,", `from:qb,
    functions:{ invoke: async (name, o) => { window.__calls.push('fn:'+name); if (window.__ai === 'fail') return {data:null,error:{message:'404'}}; if (window.__ai) return {data:window.__ai(o.body),error:null}; return {data:null,error:{message:'404'}}; } },`);
FAKE = FAKE.replace("else if(st.op==='insert'){", "else if(st.op==='insert'){ if(table==='photo_entries' && window.__noCols && ('title' in st.row)) return {data:null,error:{code:'PGRST204',message:\"Could not find the 'title' column of 'photo_entries' in the schema cache\"}};");
const MINI_CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}}';
const SPEECH = `
window.__speech = '';
window.SpeechRecognition = window.webkitSpeechRecognition = class { constructor(){ window.__rec = this; } start(){ window.__started=(window.__started||0)+1; setTimeout(()=>{ if(!window.__speech){ this.onerror&&this.onerror({error:'no-speech'}); this.onend&&this.onend(); return;} this.onresult({results:[[{transcript:window.__speech}]]}); setTimeout(()=>this.onend&&this.onend(),30); }, 40); } stop(){} abort(){ this.onend&&this.onend(); } };
`;

const REC = `
window.__mr = 0;
navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop(){ window.__trackStopped = (window.__trackStopped||0)+1; } }] });
window.MediaRecorder = class { static isTypeSupported(m){ return /webm/.test(m); } constructor(st,o){ this.state='inactive'; this.mimeType=(o&&o.mimeType)||'audio/webm'; window.__mr++; window.__lastOpts=o; }
  start(){ this.state='recording'; }
  stop(){ if(this.state==='inactive') return; this.state='inactive'; setTimeout(()=>{ this.ondataavailable&&this.ondataavailable({data:new Blob([new Uint8Array(3000)],{type:this.mimeType})}); this.onstop&&this.onstop(); },10); } };
`;

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const res = []; const check = (n, ok, x) => res.push({ n, ok: !!ok, x });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|push-notify/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(SPEECH); await page.addInitScript(REC);
  let stt = { status: 200, text: 'Modtaget tolv plader gips på lageret i hal 2 fra Silvan' }; const sttCalls = [];
  await page.route('**/*', route => {
    const rq = route.request(), u = rq.url();
    if (u.includes('/.netlify/functions/voice-transcribe')) { sttCalls.push({ u, h: rq.headers(), n: (rq.postDataBuffer() || []).length }); return route.fulfill({ status: stt.status, contentType: 'application/json', body: JSON.stringify(stt.status === 200 ? { ok: true, text: stt.text, data: stt.data } : { error: 'x' }) }); }
    if (u.includes('push-notify')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    if (u.startsWith('file://')) return route.continue();
    if (u.includes('supabase-js')) return route.fulfill({ contentType: 'application/javascript', body: FAKE });
    if (u.endsWith('.js') || u.includes('tailwindcss')) return route.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' });
    return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
  });
  await page.goto('file:///home/claude/unisjak/index.html');
  await page.addStyleTag({ content: MINI_CSS });
  await page.waitForTimeout(200);
  await page.evaluate(() => lpGo('login'));
  await page.fill('#login-email', 'm@t.dk'); await page.fill('#login-password', 'testtest1'); await page.click('#btn-login');
  await page.waitForTimeout(600);
  // 1) Optag -> transskribér -> udfyld (materiale uden foto)
  await page.evaluate(() => { S.currentProject = 'p1'; quickVoice('materiale'); });
  await page.waitForTimeout(150);
  check('optager (ikke browser-SR)', await page.evaluate(() => window.__mr === 1 && !window.__started && !!VC.rec));
  check('panel viser OPTAGER + Stop + bjælke', await page.evaluate(() => { const b = document.querySelector('#modal-photo-note [data-voicebox="photo"]'); return /OPTAGER/.test(b.innerText) && /Stop/.test(b.innerText) && !!document.getElementById('rec-banner') && /OPTAGER/.test(document.getElementById('rec-banner').innerText); }));
  await page.waitForTimeout(800);
  await page.click('#modal-photo-note [data-voicebox="photo"] .vbtn'); await page.waitForTimeout(500);
  check('server kaldt med lyd + auth', sttCalls.length === 1 && /^Bearer \w+/.test(sttCalls[0].h.authorization) && /audio\/webm/.test(sttCalls[0].h['content-type']) && sttCalls[0].n >= 3000, JSON.stringify(sttCalls[0] && { h: sttCalls[0].h, n: sttCalls[0].n }));
  check('hint indeholder fornavne/sager', /kind=materiale/.test(sttCalls[0].u) && /hint=/.test(sttCalls[0].u), sttCalls[0].u);
  check('felter udfyldt fra transskription', await page.evaluate(() => $('pf-title').value === 'Gips' && $('pf-qty').value === '12 plader' && /Silvan/.test($('photo-note-text').value)));
  check('mikrofon lukket', await page.evaluate(() => window.__trackStopped >= 1 && !VC.rec && !VC.busy));
  await page.evaluate(() => closeModal('modal-photo-note'));
  // 2) Timer
  stt.text = 'fra 6 til 15:30 halv times pause rør i køkkenet';
  await page.evaluate(() => openTimerModalForDate(new Date()));
  await page.click('#modal-timer [data-voicebox="timer"] .vbtn'); await page.waitForTimeout(850);
  await page.click('#modal-timer [data-voicebox="timer"] .vbtn'); await page.waitForTimeout(500);
  check('timer udfyldt', await page.evaluate(() => $('timer-start').value === '06:00' && $('timer-end').value === '15:30' && $('timer-pause').value === '30'));
  await page.evaluate(() => closeModal('modal-timer'));
  // 2b) AI-struktureret: flere materialer + ekstraarbejde + dato
  stt = { status: 200, text: 'tyve meter pex og ti knæ til hal to', data: { items: [{ name: 'PEX rør', quantity: '20 m' }, { name: 'Knæ 90°', quantity: '10 stk' }], location: 'Hal 2', note: 'Ahlsell' } };
  await page.evaluate(() => { S.currentProject = 'p1'; quickVoice('materiale'); });
  await page.waitForTimeout(850); await page.click('#modal-photo-note [data-voicebox="photo"] .vbtn'); await page.waitForTimeout(500);
  check('AI: flere materialer samlet', await page.evaluate(() => $('pf-title').value === 'PEX rør, Knæ 90°' && /20 m PEX rør, 10 stk Knæ 90°/.test($('pf-qty').value) && $('pf-loc').value === 'Hal 2' && /Ahlsell/.test($('photo-note-text').value)), await page.evaluate(() => $('pf-title').value + '|' + $('pf-qty').value));
  check('viser Hørte: tekst', await page.evaluate(() => /Hørte: “tyve meter pex/.test(document.querySelector('#modal-photo-note [data-voicebox="photo"] .vstat').textContent)));
  await page.evaluate(() => closeModal('modal-photo-note'));
  stt = { status: 200, text: 'i går seks til halv fire ekstra rør', data: { start: '06:00', end: '15:30', pause: 30, date: '2026-11-29', extra: true, notes: 'Rør' } };
  await page.evaluate(() => openTimerModalForDate(new Date()));
  await page.click('#modal-timer [data-voicebox="timer"] .vbtn'); await page.waitForTimeout(850); await page.click('#modal-timer [data-voicebox="timer"] .vbtn'); await page.waitForTimeout(500);
  check('AI timer: dato + ekstra + tider', await page.evaluate(() => $('timer-date-input').value === '2026-11-29' && $('timer-extra').checked && $('timer-start').value === '06:00' && $('timer-end').value === '15:30'));
  await page.evaluate(() => closeModal('modal-timer'));
  // 3) For kort optagelse
  await page.evaluate(() => { window.__speech = ''; openTimerModalForDate(new Date()); });
  const n0 = sttCalls.length;
  await page.click('#modal-timer [data-voicebox="timer"] .vbtn'); await page.waitForTimeout(100);
  await page.click('#modal-timer [data-voicebox="timer"] .vbtn'); await page.waitForTimeout(300);
  check('for kort optagelse: ingen serverkald + besked', sttCalls.length === n0 && /hørte ingenting/.test(await page.evaluate(() => $('toast').textContent)));
  await page.evaluate(() => closeModal('modal-timer'));
  // 4) Server ikke sat op (503) -> skifter til browser-SR
  stt = { status: 503 };
  await page.evaluate(() => openTimerModalForDate(new Date()));
  await page.click('#modal-timer [data-voicebox="timer"] .vbtn'); await page.waitForTimeout(850);
  await page.click('#modal-timer [data-voicebox="timer"] .vbtn'); await page.waitForTimeout(400);
  check('503: skifter til browser-talegenkendelse', await page.evaluate(() => S.sttOff === true && /browserens egen/.test($('toast').textContent) && !VC.busy && !VC.rec));
  await page.evaluate(() => { window.__speech = 'fra 7 til 16'; });
  await page.click('#modal-timer [data-voicebox="timer"] .vbtn'); await page.waitForTimeout(400);
  check('derefter bruges SR', await page.evaluate(() => window.__started === 1 && $('timer-start').value === '07:00'));
  await page.evaluate(() => closeModal('modal-timer'));
  // 5) Til/fra
  await page.evaluate(() => { S.sttOff = false; });
  const on = () => page.evaluate(() => ({ boxes: [...document.querySelectorAll('[data-voicebox]')].filter(e => e.querySelector('.vbtn')).length, btns: [...document.querySelectorAll('[data-voiceonly]')].filter(e => !e.classList.contains('hidden')).length, on: voiceOn() }));
  await page.evaluate(() => { openTimerModalForDate(new Date()); renderVoiceBoxes(); });
  let st = await on(); check('standard: stemme til', st.on && st.boxes >= 5, JSON.stringify(st));
  await page.evaluate(() => { S.profile.role = 'svend'; S.profile.features = { time: true, voice: false }; renderVoiceBoxes(); });
  st = await on(); check('bruger slået fra: ingen mikrofoner/knapper', !st.on && st.boxes === 0 && st.btns === 0, JSON.stringify(st));
  await page.evaluate(() => { const n = window.__mr; startVoice('timer'); window.__n0 = n; });
  check('startVoice gør intet når fra', await page.evaluate(() => window.__mr === window.__n0 && !VC.rec));
  await page.evaluate(() => { S.profile.features = { voice: true }; S.company.modules = Object.assign({}, S.company.modules, { voice: false }); renderVoiceBoxes(); });
  st = await on(); check('virksomhed slået fra: skjult trods bruger-til', !st.on && st.boxes === 0, JSON.stringify(st));
  await page.evaluate(() => { S.company.modules.voice = true; S.profile.features = { voice: true }; renderVoiceBoxes(); });
  st = await on(); check('begge til: vises igen', st.on && st.boxes >= 5, JSON.stringify(st));
  await page.evaluate(() => { S.profile.role = 'admin'; S.profile.features = { voice: false }; });
  check('admin/formand har altid stemme (følger virksomhed)', await page.evaluate(() => voiceOn()));
  check('bjælken er væk når der ikke optages', await page.evaluate(() => !document.getElementById('rec-banner') && !document.querySelector('.vrec')));
  check('ingen JS-fejl', errors.length === 0, errors.join(' | '));
  await browser.close();
  let bad = 0; res.forEach(r => { if (!r.ok) bad++; console.log((r.ok ? 'OK   ' : 'FEJL ') + r.n + (r.ok ? '' : '  -> ' + (r.x || ''))); });
  console.log(bad ? bad + ' FEJL' : 'ALLE ' + res.length + ' OK');
  process.exit(bad ? 1 : 0);
})();
