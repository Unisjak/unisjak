const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'};
 PQ.cp=[{id:'P1',name:'Rør',wage:200,posts:[],paid_hours:1600,sales_hours:1600}];
 PQ.assets=[{id:'A1',kind:'bil',name:'Bil',posts:[{label:'Leasing',amount:4340,per:'md'}],use_days:21,hours_day:7.4}];
 PQ.pp=[]; PQ.dirty=new Map(); FK.view='x'; try{fkRender()}catch(e){}
 pqPpSet('U1','P1'); const a=pqPersonCost('U1'); pqPpSet('U1',undefined,'A1'); const bb=pqPersonCost('U1');
 r.noCar=Math.round(a.total)===200; r.withCar=Math.round(bb.car*100)/100===Math.round(4340/21/7.4*100)/100&&bb.total>a.total;
 r.dirty=PQ.dirty.get('pp|U1').car==='A1'; PQ.loaded=true; r.idle=whIdleRate('u','U1');
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
