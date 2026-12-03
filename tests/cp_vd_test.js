const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{cpMatsVdInit();const o={};o.opts=document.getElementById('cpm-vd').options.length;CPM={list:[{name:'Stabilgrus',min:'',proctor:'',dmax:'',wopt:''}],busy:false};const sel=document.getElementById('cpm-vd');sel.value='0';cpMatsVd(sel);sel.value='4';cpMatsVd(sel);sel.value='0';cpMatsVd(sel);o.list=CPM.list.map(m=>m.name+'='+m.min);o.html=document.getElementById('cpm-list').children.length;return o});
console.log(JSON.stringify(r),errs);await b.close()})()
