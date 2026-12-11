const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; document.body.insertAdjacentHTML('beforeend','<input id="area-q" value="Haderslevvej"><div id="area-sug"></div>');
 let view=null; AREA.map={setView:(c,z)=>{view=c}}; window.toast=()=>{};
 window.fetch=async u=>({json:async()=>String(u).includes('nominatim')?[{display_name:'Haderslevvej, Kolding',lat:'55.49',lon:'9.47'}]:[{tekst:'Haderslevvej',data:{}}]});
 areaSearch(); await new Promise(x=>setTimeout(x,500));
 r.forslag=document.querySelectorAll('#area-sug button').length===1;
 await areaGo(0); r.gaarTil=view&&view[0]===55.49;
 view=null; document.getElementById('area-q').value='Kolding'; await areaFind(); r.soeg=view&&view[1]===9.47;
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
