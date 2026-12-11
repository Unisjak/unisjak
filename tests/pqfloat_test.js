const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{ const r={};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.company={name:'T',modules:{invoice:true,price:true}};
 try{ r.fn=typeof pqGoMachines==='function'; pqGoMachines(); await new Promise(x=>setTimeout(x,300)); r.tab=PQ.tab==='maskiner'&&FK.view==='q-prices';
 pqMark('price_items','x1',{name:'a'}); await new Promise(x=>setTimeout(x,100));
 const b=document.getElementById('pq-float'); r.float=!!b&&/Gem ændringer \(1\)/.test(b.textContent)&&b.dataset.act==='pq-save-all';
 r.mach=typeof whMachHtml()==='string'; PQ.dirty.clear(); pqFloat(); r.gone=!document.getElementById('pq-float'); }catch(e){r.err=e.message}
 return r});console.log(JSON.stringify(o),errs);await b.close()})()
