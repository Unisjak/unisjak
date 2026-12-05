// Renderer til UniSjak Hjemmeside (v2). Ren funktion: data (website_public / website_preview) -> HTML-streng.
// Bruges både af den offentlige side (site.mjs) og af forhåndsvisningen i appen, så de altid ser ens ud.
// Ingen eksterne ressourcer: skrifttyper ligger på vores egen server (/fonts), ingen CDN, ingen analytics -> intet cookiebanner.
import { esc } from './crm-auth.mjs';

export const TEMPLATES = ['klassisk', 'moderne', 'kompakt'];
const INK = '#10161D';
const hex = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#FF5500');
const rgb = c => { const n = parseInt(hex(c).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; const [r, g, b] = rgb(c); return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// Farve der kan bruges som tekst på hvid (min. 4,5:1), uden at ændre kundens egen farve til knapper o.l.
const textAccent = c => { let t = 0, x = hex(c); while (contrast(x, '#ffffff') < 4.6 && t < 1) { t += .08; x = mix(hex(c), INK, t); } return x; };
const tel = s => String(s || '').replace(/[^\d+]/g, '');
const paras = t => String(t || '').split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const clean = (a, n) => (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object').slice(0, n);

const CSS = `
@font-face{font-family:Inter;font-weight:400;font-style:normal;font-display:swap;src:url(/fonts/inter-400.woff) format("woff")}
@font-face{font-family:Inter;font-weight:600;font-style:normal;font-display:swap;src:url(/fonts/inter-600.woff) format("woff")}
@font-face{font-family:"Inter Display";font-weight:800;font-style:normal;font-display:swap;src:url(/fonts/interdisplay-800.woff) format("woff")}
@font-face{font-family:Fraunces;font-weight:600;font-style:normal;font-display:swap;src:url(/fonts/fraunces-600.woff2) format("woff2")}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:76px}
body{margin:0;font:400 1.0625rem/1.65 var(--sans);color:var(--ink);background:#fff;-webkit-text-size-adjust:100%;text-rendering:optimizeLegibility}
img{max-width:100%;display:block}a{color:inherit}h1,h2,h3,p,ul{margin:0}ul{padding:0;list-style:none}
:focus-visible{outline:3px solid var(--ta);outline-offset:3px;border-radius:4px}
.w{max-width:1120px;margin:0 auto;padding:0 max(20px,env(safe-area-inset-left,0px))}
.skip{position:absolute;left:-999px;top:8px;background:#fff;color:var(--ink);padding:8px 12px;border-radius:6px;z-index:50}.skip:focus{left:8px}
h1,h2{font-family:var(--head);font-weight:var(--hw);letter-spacing:var(--ls);text-wrap:balance}
h1{font-size:clamp(2.4rem,5.6vw,4.4rem);line-height:1.04}h2{font-size:clamp(1.75rem,3.3vw,2.6rem);line-height:1.12}h3{font:600 1.15rem/1.3 var(--sans)}
.lead{color:var(--mut);max-width:60ch;margin-top:12px}
section{padding:clamp(56px,8vw,104px) 0}.alt{background:var(--soft)}
.btn{display:inline-flex;align-items:center;gap:8px;font:600 1rem/1 var(--sans);padding:15px 22px;border-radius:var(--r);text-decoration:none;border:2px solid var(--a);background:var(--a);color:var(--on);cursor:pointer;transition:transform .15s,box-shadow .15s}
.btn:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(16,22,29,.22)}.btn.ghost{background:transparent;color:inherit;border-color:currentColor}
/* topbar + header */
.tb{background:var(--ink);color:#c9d1da;font-size:.875rem}.tb .w{display:flex;gap:22px;justify-content:flex-end;padding-top:8px;padding-bottom:8px;flex-wrap:wrap}.tb a{text-decoration:none}.tb a:hover{color:#fff}
header.top{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.97);border-bottom:1px solid var(--line);backdrop-filter:saturate(1.4) blur(8px)}
header.top .w{display:flex;align-items:center;justify-content:space-between;gap:18px;min-height:68px}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none;font:800 1.2rem/1.1 var(--disp);letter-spacing:-.02em}.brand img{height:40px;width:auto;max-width:160px;object-fit:contain}
nav{display:flex;gap:26px}nav a{text-decoration:none;font-weight:600;font-size:.95rem;color:var(--mut)}nav a:hover{color:var(--ink)}
header .btn{padding:11px 18px;font-size:.95rem}
/* hero */
.hero{position:relative;color:#fff;background:var(--ink);overflow:hidden}
.hero.ph{background-size:cover;background-position:center}
.hero.ph::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(16,22,29,.9) 0%,rgba(16,22,29,.62) 55%,rgba(16,22,29,.28) 100%)}
.hero.bp{background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:56px 56px;background-color:var(--ink)}
.hero.bp::after{content:"";position:absolute;left:0;bottom:0;width:min(46vw,560px);height:10px;background:var(--a)}
.hero .w{position:relative;padding-top:clamp(64px,10vw,128px);padding-bottom:clamp(72px,10vw,136px)}
.hero h1{max-width:15ch}.hero .sub{font-size:clamp(1.05rem,1.6vw,1.25rem);max-width:46ch;margin-top:20px;color:#dbe2ea}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin-top:32px}.hero .btn.ghost{color:#fff}
/* faktastribe */
.facts{background:#fff;border-bottom:1px solid var(--line)}.facts .w{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:0}
.fact{padding:22px 22px 22px 0;border-left:1px solid var(--line);padding-left:22px}.fact:first-child{border-left:0;padding-left:0}
.fact b{display:block;font-size:.8125rem;font-weight:600;color:var(--mut);margin-bottom:2px}.fact span,.fact a{font:600 1.05rem/1.35 var(--sans);text-decoration:none;overflow-wrap:anywhere}
/* ydelser: tilbudsark */
.ledger{margin-top:36px;border-top:2px solid var(--ink)}.ledger li{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:24px;padding:22px 0;border-bottom:1px solid var(--line)}.ledger p{color:var(--mut)}
/* proces */
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(20px,4vw,48px);margin-top:40px;counter-reset:s}.steps li{counter-increment:s;border-top:4px solid var(--a);padding-top:18px}
.steps li::before{content:counter(s);display:block;font:var(--hw) 2.6rem/1 var(--head);color:var(--ta);margin-bottom:10px}.steps p{color:var(--mut);margin-top:6px}
/* galleri */
.gal{display:flex;flex-wrap:wrap;gap:12px;margin-top:36px}
.gal a{position:relative;display:block;overflow:hidden;border-radius:var(--rc);background:var(--soft);cursor:zoom-in;flex:1 1 calc(33.333% - 12px);height:clamp(190px,24vw,300px)}
.gal.big a:first-child{flex:2 1 calc(66.666% - 12px)}
.gal img{width:100%;height:100%;object-fit:cover;transition:transform .4s}.gal a:hover img{transform:scale(1.03)}
.gal figcaption{position:absolute;left:0;right:0;bottom:0;padding:34px 14px 12px;background:linear-gradient(transparent,rgba(16,22,29,.78));color:#fff;font-size:.9rem;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.tag{background:var(--a);color:var(--on);font:600 .75rem/1 var(--sans);padding:5px 8px;border-radius:5px}
dialog{border:0;padding:0;background:transparent;max-width:min(94vw,1100px);max-height:92vh;overflow:visible}dialog::backdrop{background:rgba(16,22,29,.88)}
dialog img{max-height:84vh;width:auto;margin:0 auto;border-radius:8px}dialog p{color:#fff;text-align:center;margin-top:10px}dialog button{position:absolute;right:0;top:-44px;background:#fff;border:0;border-radius:999px;width:36px;height:36px;font-size:20px;cursor:pointer}
/* om */
.about{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(28px,6vw,80px);align-items:start}.about .txt p{margin-bottom:16px;max-width:62ch}
/* faq */
.faq{margin-top:32px;max-width:820px;border-top:2px solid var(--ink)}.faq details{border-bottom:1px solid var(--line)}.faq summary{cursor:pointer;list-style:none;padding:20px 40px 20px 0;font:600 1.1rem/1.4 var(--sans);position:relative}
.faq summary::-webkit-details-marker{display:none}.faq summary::after{content:"+";position:absolute;right:4px;top:16px;font-size:1.6rem;color:var(--ta);transition:transform .2s}.faq details[open] summary::after{transform:rotate(45deg)}.faq details p{padding:0 40px 22px 0;color:var(--mut);max-width:66ch}
/* kontakt */
.contact{background:var(--ink);color:#fff}.contact .lead{color:#b9c3cf}.ct{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:clamp(28px,6vw,80px);margin-top:36px;align-items:start}
.bigtel{display:block;font:800 clamp(1.9rem,4vw,2.9rem)/1.1 var(--disp);letter-spacing:-.02em;text-decoration:none;margin-bottom:22px}
.info p{margin-bottom:14px;color:#dbe2ea}.info b{display:block;font-size:.8125rem;font-weight:600;color:#93a0ae}.info a{text-decoration:none}
.card{background:#fff;color:var(--ink);border-radius:var(--rc);padding:clamp(20px,3vw,32px)}
form{display:grid;gap:14px}label{display:grid;gap:6px;font-weight:600;font-size:.9rem}
input,textarea{font:inherit;padding:13px 14px;border:1px solid #c3ccd6;border-radius:8px;width:100%;background:#fff;color:var(--ink)}input:focus,textarea:focus{outline:3px solid var(--ta);outline-offset:0;border-color:var(--ta)}textarea{min-height:120px;resize:vertical}
.hp{position:absolute;left:-9999px;height:0;overflow:hidden}.note{font-size:.8125rem;color:var(--mut)}.ok{background:#e8f6ec;border:1px solid #8bd0a0;border-radius:10px;padding:16px;font-weight:600;color:#14532d}.err{color:#b3261e;font-weight:600;margin-top:10px}
.qcard{background:#fff;color:var(--ink);border-radius:var(--rc);padding:clamp(20px,3vw,30px);box-shadow:0 24px 60px rgba(0,0,0,.28)}.qcard h2{font:var(--hw) 1.5rem/1.2 var(--head);margin-bottom:14px}.qcard textarea{min-height:84px}
footer{background:#0a0f14;color:#9aa6b3;padding:30px 0 calc(30px + env(safe-area-inset-bottom,0px));font-size:.9rem}footer a{color:#fff}footer .w{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
.draft{background:var(--a);color:var(--on);text-align:center;font:600 .85rem/1 var(--sans);padding:9px 10px}
.mbar{display:none}
@media(max-width:860px){nav{display:none}.ledger li{grid-template-columns:1fr;gap:6px}.steps{grid-template-columns:1fr}.about,.ct{grid-template-columns:1fr}.gal a,.gal.big a:first-child{flex:1 1 calc(50% - 12px);height:170px}.gal.big a:first-child{flex-basis:100%;height:220px}.hero .qcard{display:none}.tb{display:none}.facts .w{grid-template-columns:1fr 1fr}.fact,.fact:first-child{border-left:0;padding-left:0;padding-right:12px}.fact{border-top:1px solid var(--line)}.fact:nth-child(-n+2){border-top:0}
.mbar{display:grid;grid-template-columns:1fr 1fr;gap:8px;position:fixed;left:0;right:0;bottom:0;z-index:30;padding:10px max(12px,env(safe-area-inset-left,0px)) calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid var(--line);box-shadow:0 -6px 20px rgba(16,22,29,.08)}.mbar .btn{justify-content:center;padding:14px 10px}body{padding-bottom:76px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
/* skabeloner */
.t-klassisk{--head:Fraunces,Georgia,"Times New Roman",serif;--hw:600;--ls:-.01em;--r:4px;--rc:6px}
.t-klassisk .hero h1{font-size:clamp(2.5rem,6vw,4.8rem);line-height:1.02}.t-klassisk .brand{font-family:var(--head);font-weight:600}
.t-moderne{--head:var(--disp);--hw:800;--ls:-.035em;--r:999px;--rc:22px}
.t-moderne .hero{background:#fff;color:var(--ink)}.t-moderne .hero::before,.t-moderne .hero::after{display:none}.t-moderne .hero.bp{background-image:none}
.t-moderne .hero .sub{color:var(--mut)}.t-moderne .hero .btn.ghost{color:var(--ink)}
.t-moderne .hero .w{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:clamp(28px,5vw,72px);align-items:center;padding-top:clamp(40px,7vw,88px);padding-bottom:clamp(48px,7vw,96px)}
.t-moderne .hero-img{border-radius:28px;overflow:hidden;aspect-ratio:4/5;background:var(--soft);box-shadow:0 30px 70px rgba(16,22,29,.18)}.t-moderne .hero-img img{width:100%;height:100%;object-fit:cover}
.t-moderne .ledger{border-top:0;display:grid;grid-template-columns:repeat(2,1fr);gap:14px}.t-moderne .ledger li{display:block;border:0;background:var(--tint);border-radius:var(--rc);padding:26px}.t-moderne .ledger h3{margin-bottom:6px;font-size:1.25rem}
.t-moderne .faq,.t-moderne .faq details{border-color:var(--line)}.t-moderne .steps li{border-top:0;background:var(--soft);border-radius:var(--rc);padding:26px}
.t-moderne .facts{border-bottom:0;background:var(--soft)}
.t-kompakt{--head:var(--disp);--hw:800;--ls:-.025em;--r:8px;--rc:10px}.t-kompakt body,body.t-kompakt{font-size:1rem}
.t-kompakt section{padding:clamp(40px,5vw,64px) 0}.t-kompakt h2{font-size:clamp(1.5rem,2.6vw,2rem)}
.t-kompakt .hero .w{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:clamp(24px,4vw,56px);align-items:center;padding-top:clamp(36px,5vw,64px);padding-bottom:clamp(40px,5vw,72px)}.t-kompakt h1{font-size:clamp(2rem,4.4vw,3.2rem)}
.t-kompakt .ledger{display:grid;grid-template-columns:1fr 1fr;column-gap:40px}.t-kompakt .ledger li{display:block;padding:16px 0}.t-kompakt .ledger h3{margin-bottom:2px}
.t-kompakt .gal{gap:8px}.t-kompakt .gal a,.t-kompakt .gal.big a:first-child{flex:1 1 calc(25% - 8px);height:clamp(130px,15vw,190px)}
@media(max-width:860px){.t-moderne .hero .w,.t-kompakt .hero .w{grid-template-columns:1fr}.t-moderne .ledger,.t-kompakt .ledger{grid-template-columns:1fr}.t-moderne .hero-img{aspect-ratio:4/3}}
`;

const JS = `(function(){
document.querySelectorAll('form.qf').forEach(function(f){var t0=Date.now(),m=f.parentNode.querySelector('.qm');f.addEventListener('submit',function(e){e.preventDefault();if(!f.dataset.a)return;var b=f.querySelector('button');b.disabled=true;m.className='qm note';m.textContent='Sender…';var d={};new FormData(f).forEach(function(v,k){d[k]=v});d.t=Date.now()-t0;
fetch(f.dataset.a,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().catch(function(){return{}})}).then(function(j){if(j&&j.ok){f.hidden=true;m.className='qm ok';m.textContent='Tak! Vi vender tilbage hurtigst muligt.'}else{b.disabled=false;m.className='qm err';m.textContent=j&&j.error==='limit'?'Der er sendt for mange henvendelser lige nu. Prøv igen senere.':'Det lykkedes ikke at sende. Ring eller skriv til os direkte.'}}).catch(function(){b.disabled=false;m.className='qm err';m.textContent='Det lykkedes ikke at sende. Ring eller skriv til os direkte.'})})});
var dg=document.getElementById('lb');if(dg){var im=dg.querySelector('img'),cp=dg.querySelector('p');document.querySelectorAll('.gal a').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();im.src=a.href;im.alt=a.dataset.alt||'';cp.textContent=a.dataset.cap||'';if(dg.showModal)dg.showModal()})});dg.addEventListener('click',function(e){if(e.target===dg||e.target.tagName==='BUTTON')dg.close()})}})();`;

function quickForm(action, id) {
  return `<form class="qf" data-a="${esc(action)}" method="post" onsubmit="return false"><div class="hp" aria-hidden="true"><label>Lad feltet stå tomt<input name="web" tabindex="-1" autocomplete="off"></label></div>
<label for="${id}n">Navn<input id="${id}n" name="name" required maxlength="120" autocomplete="name"></label><label for="${id}p">Telefon<input id="${id}p" name="phone" type="tel" maxlength="40" autocomplete="tel"></label><label for="${id}e">E-mail<input id="${id}e" name="email" type="email" maxlength="160" autocomplete="email"></label>
<label for="${id}m">Hvad drejer det sig om?<textarea id="${id}m" name="msg" required maxlength="3000"></textarea></label><button class="btn" type="submit">Send henvendelse</button><p class="note">Dine oplysninger bruges kun til at svare på din henvendelse.</p></form><div class="qm" role="status"></div>`;
}

export function renderSite(d, o = {}) {
  const imgBase = (o.imgBase || '').replace(/\/+$/, '');
  const img = p => (p ? `${imgBase}/${String(p).split('/').map(encodeURIComponent).join('/')}` : '');
  const tpl = TEMPLATES.includes(d.template) ? d.template : 'klassisk';
  const th = d.theme || {};
  const accent = hex(th.color), onAccent = lum(accent) > .42 ? INK : '#fff', ta = textAccent(accent), tint = mix(accent, '#ffffff', .9);
  const headFont = th.font === 'serif' ? 'Fraunces,Georgia,serif' : th.font === 'sans' ? 'var(--disp)' : null;
  const sec = { ydelser: true, referencer: true, om: true, faq: true, proces: true, kontakt: true, ...(d.sections || {}) };
  const ex = d.extra && typeof d.extra === 'object' ? d.extra : {};
  const name = d.name || 'Virksomhed', city = d.city || '', trade = d.trade || '';
  const services = clean(d.services, 12).filter(s => s.title || s.text);
  const faq = clean(ex.faq, 10).filter(f => f.q && f.a);
  const photos = clean(d.photos, 60).filter(p => p.path);
  const title = [trade && city ? `${trade} i ${city}` : (trade || city), name].filter(Boolean).join(' – ');
  const headline = d.headline || (trade && city ? `${trade} i ${city}` : name);
  const firstLine = String(d.about_text || '').split(/\n/)[0].trim();
  const sub = (ex.sub || firstLine || '').slice(0, 200);
  const desc = (ex.sub || d.about_text || d.headline || `${name}${city ? ' i ' + city : ''}`).replace(/\s+/g, ' ').slice(0, 155);
  const indexable = !!d.active && !o.preview;
  const heroImg = d.hero_path || '';
  const hasHeroImg = !!heroImg;
  const action = o.formAction || '';
  const phone = d.contact_phone ? esc(d.contact_phone) : '', telh = d.contact_phone ? esc(tel(d.contact_phone)) : '';
  const ld = [{ '@context': 'https://schema.org', '@type': 'LocalBusiness', name, ...(desc ? { description: desc } : {}), ...(d.contact_phone ? { telephone: d.contact_phone } : {}), ...(d.contact_email ? { email: d.contact_email } : {}), ...(city ? { address: { '@type': 'PostalAddress', addressLocality: city, addressCountry: 'DK' } } : {}), ...(ex.areas ? { areaServed: String(ex.areas).slice(0, 200) } : {}), ...(ex.hours ? { openingHours: String(ex.hours).slice(0, 120) } : {}), ...(o.canonical ? { url: o.canonical } : {}), ...(heroImg ? { image: img(heroImg) } : {}) }];
  if (faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: String(f.q), acceptedAnswer: { '@type': 'Answer', text: String(f.a) } })) });
  const ldJson = JSON.stringify(ld).replace(/</g, '\\u003c');

  const nav = [sec.ydelser && services.length ? ['ydelser', 'Ydelser'] : null, sec.referencer && photos.length ? ['referencer', 'Referencer'] : null, sec.om && d.about_text ? ['om', 'Om os'] : null, sec.faq && faq.length ? ['faq', 'Spørgsmål'] : null, sec.kontakt ? ['kontakt', 'Kontakt'] : null].filter(Boolean);
  const facts = [d.contact_phone ? ['Telefon', `<a href="tel:${telh}">${phone}</a>`] : null, d.contact_email ? ['E-mail', `<a href="mailto:${esc(d.contact_email)}">${esc(d.contact_email)}</a>`] : null, (ex.areas || city) ? ['Område', `<span>${esc(ex.areas || city + ' og omegn')}</span>`] : null, ex.hours ? ['Åbningstid', `<span>${esc(ex.hours)}</span>`] : null].filter(Boolean).slice(0, 4);

  const btns = `<div class="cta"><a class="btn" href="#kontakt">Få et tilbud</a>${d.contact_phone ? `<a class="btn ghost" href="tel:${telh}">Ring ${phone}</a>` : ''}</div>`;
  const heroText = `<div><h1>${esc(headline)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}${btns}</div>`;
  let hero;
  if (tpl === 'klassisk') {
    hero = `<div class="hero ${hasHeroImg ? 'ph' : 'bp'}" ${hasHeroImg ? `style="background-image:url('${esc(img(heroImg))}')"` : ''}><div class="w">${heroText}</div></div>`;
  } else {
    const right = hasHeroImg ? `<div class="hero-img"><img src="${esc(img(heroImg))}" alt="${esc(name)}"></div>` : `<div class="qcard"><h2>Få et uforpligtende tilbud</h2>${quickForm(action, 'h')}</div>`;
    hero = `<div class="hero ${tpl === 'kompakt' && !hasHeroImg ? 'bp' : ''}"><div class="w">${heroText}${right}</div></div>`;
  }

  const css = `:root{--a:${accent};--on:${onAccent};--ta:${ta};--tint:${tint};--ink:${INK};--mut:#4f5b68;--soft:#f3f5f7;--line:#dde2e8;--sans:Inter,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;--disp:"Inter Display",Inter,system-ui,sans-serif}${CSS}${headFont ? `body.t-${tpl}{--head:${headFont};--hw:${th.font === 'serif' ? 600 : 800}}` : ''}`;

  const sectionsHtml = [
    sec.ydelser && services.length ? `<section id="ydelser"><div class="w"><h2>Det kan vi hjælpe med</h2>${trade || city ? `<p class="lead">${esc(trade || 'Vores ydelser')}${city ? ' i ' + esc(city) + ' og omegn' : ''}.</p>` : ''}<ul class="ledger">${services.map(s => `<li><h3>${esc(s.title || '')}</h3><p>${esc(s.text || '')}</p></li>`).join('')}</ul></div></section>` : '',
    sec.proces && sec.kontakt ? `<section class="alt" id="sadan"><div class="w"><h2>Sådan foregår det</h2><ul class="steps"><li><h3>Fortæl om opgaven</h3><p>Ring eller skriv, og beskriv kort, hvad du skal have lavet.</p></li><li><h3>Du får et tilbud</h3><p>Vi vender tilbage med pris og tidsplan, så du ved, hvad det kommer til at koste.</p></li><li><h3>Vi udfører opgaven</h3><p>Vi aftaler en dag, laver arbejdet og rydder op efter os.</p></li></ul></div></section>` : '',
    sec.referencer && photos.length ? `<section id="referencer"><div class="w"><h2>Seneste arbejder</h2><p class="lead">Billeder fra opgaver, vi har løst.</p><div class="gal ${photos.length >= 3 && tpl !== 'kompakt' ? 'big' : ''}">${photos.map(p => `<a href="${esc(img(p.path))}" data-cap="${esc(p.caption || '')}" data-alt="${esc(p.caption || (trade ? trade + ' – ' : '') + name)}"><img loading="lazy" src="${esc(img(p.path))}" alt="${esc(p.caption || (trade ? trade + ' – ' : '') + name)}">${p.caption || p.category ? `<figcaption>${p.category ? `<span class="tag">${esc(p.category)}</span>` : ''}${esc(p.caption || '')}</figcaption>` : ''}</a>`).join('')}</div></div></section><dialog id="lb" aria-label="Billede"><button type="button" aria-label="Luk">×</button><img alt=""><p></p></dialog>` : '',
    sec.om && d.about_text ? `<section class="alt" id="om"><div class="w about"><h2>Om ${esc(name)}</h2><div class="txt">${paras(d.about_text)}</div></div></section>` : '',
    sec.faq && faq.length ? `<section id="faq"><div class="w"><h2>Ofte stillede spørgsmål</h2><div class="faq">${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></div></section>` : '',
    sec.kontakt ? `<section class="contact" id="kontakt"><div class="w"><h2>Kontakt os</h2><p class="lead">Beskriv kort opgaven, så vender vi tilbage.</p><div class="ct"><div class="info">${d.contact_phone ? `<a class="bigtel" href="tel:${telh}">${phone}</a>` : ''}${d.contact_email ? `<p><b>E-mail</b><a href="mailto:${esc(d.contact_email)}">${esc(d.contact_email)}</a></p>` : ''}${ex.hours ? `<p><b>Åbningstid</b>${esc(ex.hours)}</p>` : ''}${(ex.areas || city) ? `<p><b>Område</b>${esc(ex.areas || city + ' og omegn')}</p>` : ''}${d.cvr ? `<p><b>CVR</b>${esc(d.cvr)}</p>` : ''}</div><div class="card">${quickForm(action, 'k')}</div></div></div></section>` : '',
  ].join('\n');

  return `<!doctype html><html lang="da"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${indexable ? '' : '<meta name="robots" content="noindex,nofollow">'}${o.canonical ? `<link rel="canonical" href="${esc(o.canonical)}">` : ''}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">${heroImg ? `<meta property="og:image" content="${esc(img(heroImg))}">` : ''}
<link rel="preload" href="/fonts/inter-400.woff" as="font" type="font/woff" crossorigin>
<script type="application/ld+json">${ldJson}</script><style>${css}</style></head><body class="t-${tpl}">
<a class="skip" href="#ydelser">Spring til indhold</a>
${o.preview || !d.active ? `<div class="draft">${o.preview ? 'Forhåndsvisning – ikke udgivet endnu' : 'Kladde'}</div>` : ''}
${d.contact_phone || d.contact_email ? `<div class="tb"><div class="w">${d.contact_phone ? `<a href="tel:${telh}">${phone}</a>` : ''}${d.contact_email ? `<a href="mailto:${esc(d.contact_email)}">${esc(d.contact_email)}</a>` : ''}</div></div>` : ''}
<header class="top"><div class="w"><a class="brand" href="#">${d.logo_path ? `<img src="${esc(img(d.logo_path))}" alt="${esc(name)}">` : `<span>${esc(name)}</span>`}</a><nav aria-label="Hovedmenu">${nav.map(([id, l]) => `<a href="#${id}">${l}</a>`).join('')}</nav>${d.contact_phone ? `<a class="btn" href="tel:${telh}">Ring nu</a>` : `<a class="btn" href="#kontakt">Kontakt</a>`}</div></header>
<main>${hero}
${facts.length ? `<div class="facts"><div class="w">${facts.map(([k, v]) => `<div class="fact"><b>${k}</b>${v}</div>`).join('')}</div></div>` : ''}
${sectionsHtml}</main>
<footer><div class="w"><span>© ${new Date().getFullYear()} ${esc(name)}${d.cvr ? ' · CVR ' + esc(d.cvr) : ''}</span><a href="https://unisjak.dk" rel="noopener">Hjemmeside fra UniSjak</a></div></footer>
${sec.kontakt ? `<div class="mbar">${d.contact_phone ? `<a class="btn ghost" style="color:var(--ink)" href="tel:${telh}">Ring</a>` : ''}<a class="btn" href="#kontakt" ${d.contact_phone ? '' : 'style="grid-column:1/-1"'}>Få et tilbud</a></div>` : ''}
<script>${JS}</script></body></html>`;
}
