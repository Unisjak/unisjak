// Renderer til UniSjak Hjemmeside. Ren funktion: data (fra website_public / website_preview) -> HTML-streng.
// Bruges både af den offentlige side (site.mjs) og af forhåndsvisningen i appen, så de altid ser ens ud.
// Ingen eksterne ressourcer (ingen fonte/CDN/analytics): siden er hurtig og kræver intet cookiebanner.
import { esc } from './crm-auth.mjs';

const FONTS = {
  sans: 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif',
  serif: 'Georgia,"Times New Roman",serif',
  rund: 'ui-rounded,"SF Pro Rounded","Nunito","Segoe UI",system-ui,sans-serif',
};
export const TEMPLATES = ['klassisk', 'moderne', 'kompakt'];
const hex = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#FF5500');
const lum = c => { const n = parseInt(hex(c).slice(1), 16); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(n >> 16) + .7152 * f((n >> 8) & 255) + .0722 * f(n & 255); };
const tel = s => String(s || '').replace(/[^\d+]/g, '');
const paras = t => String(t || '').split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

export function renderSite(d, o = {}) {
  const imgBase = (o.imgBase || '').replace(/\/+$/, '');
  const img = p => (p ? `${imgBase}/${String(p).split('/').map(encodeURIComponent).join('/')}` : '');
  const tpl = TEMPLATES.includes(d.template) ? d.template : 'klassisk';
  const th = d.theme || {};
  const accent = hex(th.color), onAccent = lum(accent) > .45 ? '#12233F' : '#fff';
  const font = FONTS[th.font] || FONTS.sans;
  const sec = { ydelser: true, referencer: true, om: true, kontakt: true, ...(d.sections || {}) };
  const name = d.name || 'Virksomhed', city = d.city || '', trade = d.trade || '';
  const services = (Array.isArray(d.services) ? d.services : []).filter(s => s && (s.title || s.text));
  const photos = Array.isArray(d.photos) ? d.photos : [];
  const title = [trade && city ? `${trade} i ${city}` : (trade || city), name].filter(Boolean).join(' – ');
  const headline = d.headline || (trade && city ? `${trade} i ${city}` : name);
  const desc = (d.about_text || d.headline || `${name}${city ? ' i ' + city : ''}`).replace(/\s+/g, ' ').slice(0, 155);
  const indexable = !!d.active && !o.preview;
  const ld = { '@context': 'https://schema.org', '@type': 'LocalBusiness', name, ...(desc ? { description: desc } : {}), ...(d.contact_phone ? { telephone: d.contact_phone } : {}), ...(d.contact_email ? { email: d.contact_email } : {}), ...(city ? { address: { '@type': 'PostalAddress', addressLocality: city, addressCountry: 'DK' } } : {}), ...(o.canonical ? { url: o.canonical } : {}), ...(d.hero_path ? { image: img(d.hero_path) } : {}) };
  const ldJson = JSON.stringify(ld).replace(/</g, '\\u003c');
  const nav = [sec.ydelser && services.length ? ['ydelser', 'Ydelser'] : null, sec.referencer && photos.length ? ['referencer', 'Referencer'] : null, sec.om && d.about_text ? ['om', 'Om os'] : null, sec.kontakt ? ['kontakt', 'Kontakt'] : null].filter(Boolean);
  const phoneBtn = d.contact_phone ? `<a class="btn" href="tel:${esc(tel(d.contact_phone))}">Ring ${esc(d.contact_phone)}</a>` : '';
  const hero = d.hero_path ? `style="background-image:linear-gradient(rgba(10,20,35,.55),rgba(10,20,35,.55)),url('${esc(img(d.hero_path))}')"` : '';
  const action = o.formAction || '';

  const css = `
:root{--a:${accent};--on:${onAccent};--ink:#12233F;--mut:#566070;--bg:#fff;--soft:#F4F6F9;--f:${font}}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:var(--f);color:var(--ink);background:var(--bg);line-height:1.6;-webkit-text-size-adjust:100%}
img{max-width:100%;display:block}a{color:inherit}
.w{max-width:1080px;margin:0 auto;padding:0 20px}
header.top{position:sticky;top:0;z-index:5;background:rgba(255,255,255,.96);border-bottom:1px solid #e3e8ef;backdrop-filter:blur(6px)}
header.top .w{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:60px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;text-decoration:none;font-size:18px}.brand img{height:36px;width:auto}
nav a{margin-left:18px;text-decoration:none;font-weight:600;font-size:14px;color:var(--mut)}nav a:hover{color:var(--ink)}
.hero{background:linear-gradient(135deg,var(--a),#12233F);background-size:cover;background-position:center;color:#fff;padding:96px 0 88px}
.hero h1{font-size:clamp(30px,5vw,52px);line-height:1.1;margin:0 0 14px;max-width:18ch}.hero p{font-size:18px;max-width:52ch;margin:0 0 26px;opacity:.95}
.btn{display:inline-block;background:var(--a);color:var(--on);font-weight:800;padding:13px 22px;border-radius:10px;text-decoration:none;border:0;font:inherit;font-weight:800;cursor:pointer}
.hero .btn{box-shadow:0 0 0 2px #fff inset}.btn.alt{background:transparent;color:#fff;box-shadow:0 0 0 2px #fff inset;margin-left:10px}
section{padding:64px 0}section:nth-of-type(even){background:var(--soft)}
h2{font-size:clamp(24px,3.4vw,34px);margin:0 0 8px}.lead{color:var(--mut);margin:0 0 28px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.card{background:#fff;border:1px solid #e3e8ef;border-radius:12px;padding:20px;border-top:4px solid var(--a)}.card h3{margin:0 0 6px;font-size:18px}.card p{margin:0;color:var(--mut)}
.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.gal figure{margin:0;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e3e8ef}.gal img{width:100%;aspect-ratio:4/3;object-fit:cover}
.gal figcaption{padding:10px 14px;font-size:14px;color:var(--mut)}.tag{display:inline-block;background:var(--a);color:var(--on);font-size:11px;font-weight:800;border-radius:6px;padding:1px 7px;margin-right:6px}
.about{max-width:68ch}.about p{margin:0 0 14px}
form{display:grid;gap:12px;max-width:560px}label{font-weight:700;font-size:14px;display:grid;gap:4px}
input,textarea{font:inherit;padding:11px 12px;border:1px solid #c9d2de;border-radius:8px;width:100%;background:#fff;color:var(--ink)}textarea{min-height:130px}
.hp{position:absolute;left:-9999px;height:0;overflow:hidden}.ok{background:#e8f6ec;border:1px solid #8bd0a0;border-radius:10px;padding:14px;font-weight:700}.err{color:#b3261e;font-weight:700}
.ct{display:grid;grid-template-columns:1fr 1fr;gap:36px}@media(max-width:760px){.ct{grid-template-columns:1fr}.hero{padding:64px 0}nav{display:none}}
footer{background:#12233F;color:#cfd8e6;padding:28px 0;font-size:14px}footer a{color:#fff}
.draft{background:#12233F;color:#fff;text-align:center;font-size:13px;padding:7px 10px;font-weight:700}
${tpl === 'moderne' ? `
.hero{padding:120px 0 100px;background-color:#0e1a2c}.hero h1{font-size:clamp(34px,6vw,64px);letter-spacing:-.02em;max-width:16ch}
.card,.gal figure{border-radius:20px;border:0;box-shadow:0 6px 24px rgba(18,35,63,.09)}.card{border-top:0;padding:26px}.btn{border-radius:999px}
h2{letter-spacing:-.01em}section{padding:84px 0}` : ''}
${tpl === 'kompakt' ? `
.hero{padding:40px 0 36px}.hero h1{font-size:clamp(24px,4vw,36px);max-width:none}.hero p{font-size:16px;margin-bottom:18px}
section{padding:38px 0}.card{padding:14px}.gal{grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}h2{font-size:24px}.lead{margin-bottom:16px}.btn{padding:10px 16px;border-radius:6px}` : ''}
${tpl === 'klassisk' ? `.hero{text-align:center}.hero h1,.hero p{margin-left:auto;margin-right:auto}h2{text-align:center}.lead{text-align:center}.cards{justify-content:center}` : ''}`;

  const js = `(function(){var f=document.getElementById('kf');if(!f||!f.dataset.a)return;var t0=Date.now();f.addEventListener('submit',function(e){e.preventDefault();var b=f.querySelector('button'),m=document.getElementById('km');b.disabled=true;m.className='';m.textContent='Sender…';var d={};new FormData(f).forEach(function(v,k){d[k]=v});d.t=Date.now()-t0;fetch(f.dataset.a,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().catch(function(){return{}})}).then(function(j){if(j&&j.ok){f.hidden=true;m.className='ok';m.textContent='Tak! Vi vender tilbage hurtigst muligt.'}else{b.disabled=false;m.className='err';m.textContent=j&&j.error==='limit'?'Der er sendt for mange henvendelser lige nu. Prøv igen senere.':'Det lykkedes ikke at sende. Ring eller skriv til os direkte.'}}).catch(function(){b.disabled=false;m.className='err';m.textContent='Det lykkedes ikke at sende. Ring eller skriv til os direkte.'})})})();`;

  return `<!doctype html><html lang="da"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${indexable ? '' : '<meta name="robots" content="noindex,nofollow">'}${o.canonical ? `<link rel="canonical" href="${esc(o.canonical)}">` : ''}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">${d.hero_path ? `<meta property="og:image" content="${esc(img(d.hero_path))}">` : ''}
<script type="application/ld+json">${ldJson}</script><style>${css}</style></head><body>
${o.preview || !d.active ? `<div class="draft">${o.preview ? 'Forhåndsvisning – ikke udgivet endnu' : 'Kladde'}</div>` : ''}
<header class="top"><div class="w"><a class="brand" href="#">${d.logo_path ? `<img src="${esc(img(d.logo_path))}" alt="${esc(name)}">` : ''}<span>${esc(name)}</span></a><nav>${nav.map(([id, l]) => `<a href="#${id}">${l}</a>`).join('')}</nav></div></header>
<div class="hero" ${hero}><div class="w"><h1>${esc(headline)}</h1>${d.about_text ? `<p>${esc(d.about_text.split(/\n/)[0].slice(0, 180))}</p>` : ''}<a class="btn" href="#kontakt">Få et uforpligtende tilbud</a>${d.contact_phone ? `<a class="btn alt" href="tel:${esc(tel(d.contact_phone))}">${esc(d.contact_phone)}</a>` : ''}</div></div>
${sec.ydelser && services.length ? `<section id="ydelser"><div class="w"><h2>Det kan vi hjælpe med</h2><p class="lead">${esc(trade || 'Vores ydelser')}${city ? ' i ' + esc(city) + ' og omegn' : ''}</p><div class="cards">${services.map(s => `<div class="card"><h3>${esc(s.title || '')}</h3><p>${esc(s.text || '')}</p></div>`).join('')}</div></div></section>` : ''}
${sec.referencer && photos.length ? `<section id="referencer"><div class="w"><h2>Seneste arbejder</h2><p class="lead">Billeder fra opgaver vi har løst</p><div class="gal">${photos.map(p => `<figure><img loading="lazy" src="${esc(img(p.path))}" alt="${esc(p.caption || (trade ? trade + ' – ' : '') + name)}">${p.caption || p.category ? `<figcaption>${p.category ? `<span class="tag">${esc(p.category)}</span>` : ''}${esc(p.caption || '')}</figcaption>` : ''}</figure>`).join('')}</div></div></section>` : ''}
${sec.om && d.about_text ? `<section id="om"><div class="w"><h2>Om ${esc(name)}</h2><div class="about">${paras(d.about_text)}</div></div></section>` : ''}
${sec.kontakt ? `<section id="kontakt"><div class="w"><h2>Kontakt os</h2><p class="lead">Beskriv kort opgaven, så vender vi tilbage.</p><div class="ct"><div>${d.contact_phone ? `<p><b>Telefon</b><br><a href="tel:${esc(tel(d.contact_phone))}">${esc(d.contact_phone)}</a></p>` : ''}${d.contact_email ? `<p><b>E-mail</b><br>${esc(d.contact_email)}</p>` : ''}${city ? `<p><b>Område</b><br>${esc(city)} og omegn</p>` : ''}${d.cvr ? `<p><b>CVR</b><br>${esc(d.cvr)}</p>` : ''}</div>
<div><form id="kf" data-a="${esc(action)}" method="post" onsubmit="return false"><div class="hp" aria-hidden="true"><label>Lad feltet stå tomt<input name="web" tabindex="-1" autocomplete="off"></label></div>
<label>Navn<input name="name" required maxlength="120" autocomplete="name"></label><label>Telefon<input name="phone" type="tel" maxlength="40" autocomplete="tel"></label><label>E-mail<input name="email" type="email" maxlength="160" autocomplete="email"></label><label>Besked<textarea name="msg" required maxlength="3000"></textarea></label>
<p style="font-size:12px;color:var(--mut);margin:0">Dine oplysninger bruges kun til at svare på din henvendelse.</p><button class="btn" type="submit">Send henvendelse</button></form><div id="km" role="status"></div></div></div></div></section>` : ''}
<footer><div class="w">© ${new Date().getFullYear()} ${esc(name)}${d.cvr ? ' · CVR ' + esc(d.cvr) : ''} · <a href="https://unisjak.dk" rel="noopener">Hjemmeside fra UniSjak</a></div></footer>
<script>${js}</script></body></html>`;
}
