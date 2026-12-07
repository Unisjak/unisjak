const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; document.getElementById('boot-screen')&&document.getElementById('boot-screen').classList.add('hidden');
 document.getElementById('app-root').classList.remove('hidden'); const st=document.createElement('style'); st.textContent='.hidden{display:none!important}.fixed{position:fixed}.inset-0{inset:0}[id^=modal-]{z-index:50;left:0;top:0;width:100vw;height:100vh}#modal-share{z-index:60}'; document.head.appendChild(st); r.fx=[...document.querySelectorAll('div.fixed,section.fixed')].filter(el=>{const cs=getComputedStyle(el),b=el.getBoundingClientRect();return cs.display!=='none'&&b.width>innerWidth*.9&&b.height>innerHeight*.9}).map(el=>el.id+':'+getComputedStyle(el).zIndex); const esc=()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
 r.par=document.getElementById('modal-ot').parentElement.tagName+'#'+document.getElementById('modal-ot').parentElement.id; show('modal-ot',true); r.dbg=(()=>{const el=document.getElementById('modal-ot');const cs=getComputedStyle(el),b=el.getBoundingClientRect();return [cs.position,cs.display,cs.zIndex,b.width,b.height,innerWidth,innerHeight,el.className]})(); r.open=!document.getElementById('modal-ot').classList.contains('hidden'); esc(); r.closed=document.getElementById('modal-ot').classList.contains('hidden');
 show('modal-case',true); esc(); r.case=document.getElementById('modal-case').classList.contains('hidden');
 show('modal-ot',true); show('modal-share',true); esc(); r.top=[document.getElementById('modal-share').classList.contains('hidden'),document.getElementById('modal-ot').classList.contains('hidden')];
 return r;});
console.log(JSON.stringify(o),errs);await b.close();})();
