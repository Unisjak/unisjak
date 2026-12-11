const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.company={modules:{hvh:true,invoice:true,price:true}};
 document.body.insertAdjacentHTML('beforeend','<div id="hvh-root-pc"></div><div id="share-body"></div><div id="modal-share" class="hidden"></div><div id="wh-ov" class="hidden"></div>');
 S.profiles=[{id:'u1',company_id:'c1',full_name:'Morten',role:'admin',title:'Direktør',active:true},{id:'u2',company_id:'c1',full_name:'Jens',role:'svend',title:'Rørlægger',active:true},{id:'u3',company_id:'c1',full_name:'Kasper',role:'svend',title:'Maskinfører',active:true}];
 const T=whToday(); S.projects=[{id:'P1',name:'E45 Kolding',status:'aktiv',company_id:'c1',customer_id:'K1'}];
 WH.cust=[{id:'K1',name:'Munck'}]; WH.res=[{id:'R1',name:'Cat 22 t',driver_id:'u3',active:true},{id:'R2',name:'Dumper',active:true}]; WH.loaded=true;
 WH.bk=[{id:'b1',project_id:'P1',user_id:'u2',d_from:T,d_to:T}];
 PQ.loaded=true; PQ.assets=[{id:'A1',resource_id:'R2',posts:[{label:'Fin',amount:21700,per:'md'}],use_days:15,hours_day:7.4}]; PQ.cp=[{id:'C1',wage:200,posts:[],paid_hours:1924,sales_hours:1600}]; PQ.pp=[{user_id:'u1',profile_id:'C1'}];
 const D=whSumData('day'); r.counts=D.onP===1&&D.totP===3&&D.onR===0&&D.totR===2&&D.freeDays===4;
 r.cost=Math.abs(D.total-(1000+200*7.4))<0.01&&D.missing===2;
 const h=whSummaryHtml('day'); r.tiles=/data-f="u"/.test(h)&&/data-f="r"/.test(h)&&/data-f="all"/.test(h)&&/Mangler pris på 2 af 4 ledige/.test(h);
 const sh=whFreeSheetHtml('day','all'); r.sheet=/Ledige \(4\)/.test(sh)&&/Dumper/.test(sh)&&/pris mangler/.test(sh)&&/På sager \(1\)/.test(sh)&&/data-act="wh-sheet"/.test(sh);
 r.rowsOnly=/Ledige \(2\)/.test(whFreeSheetHtml('day','r'));
 whAct('wh-ledige',{m:'week',f:'u'}); r.act=/Folk · denne uge/.test($('share-body').innerHTML);
 PQ.assets=[]; PQ.pp=[]; const h2=whSummaryHtml('day'); r.noPrice=/Ledige dage/.test(h2)&&!/kr\./.test(h2);
 S.pcView='overview'; WH.loaded=true; whOvRender(); r.ov=/Åbn Hvem er hvor/.test($('wh-ov').innerHTML)&&!$('wh-ov').classList.contains('hidden');
 S.pcView='hvh'; whOvRender(); r.ovHide=$('wh-ov').classList.contains('hidden');
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
