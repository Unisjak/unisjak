const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{MP.list=[{id:'a',name:'Facade nord',fag:'Murer',kind:'Facade',version:'Rev B',created_at:'2026-12-01T10:00:00Z'},{id:'b',name:'El plan',fag:'El',kind:'El',created_at:'2026-12-02T10:00:00Z'},{id:'c',name:'Uden fag',created_at:'2026-12-02T10:00:00Z'}];
const h=mapListHtml(true);const o={chips:(h.match(/mapListF/g)||[]).length,items:(mapListItems(true).match(/mapPick/g)||[]).length};MP.q='mur';o.q=(mapListItems(true).match(/mapPick/g)||[]).length;MP.q='';MP.f='El';o.f=(mapListItems(false).match(/mapPick/g)||[]).length;MP.f='';MP.edit='a';o.edit=/me-name/.test(mapListItems(true));o.up=/map-fag/.test(mapUploadHtml(true));return o});
console.log(JSON.stringify(r),errs);await b.close()})()
