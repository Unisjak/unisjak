const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{S.company={modules:{plan:'bygherre'}};S.profile={role:'admin',company_id:'c'};S.projects=[{id:'p1',name:'Hovedgade 1',case_number:'101'},{id:'p2',name:'Skovvej 5',case_number:'102'}];S.photos=[{kind:'ks',project_id:'p1',category:'Afvigelse'},{kind:'ks',project_id:'p1',safety_level:2}];
const o={w:placeW(),wp:placeW(true),mgr:isManager()};const h=bgHousesHtml();o.cards=(h.match(/bgOpenHouse/g)||[]).length;o.open=/2 åbne/.test(h);S.company={modules:{plan:'komplet'}};o.std=placeW()+bgHousesHtml();return o});
console.log(JSON.stringify(r),errs);await b.close()})()
