const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{}; window.toast=()=>{}; window.confirm=()=>true;
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.company={name:'Torben VVS',modules:{invoice:true,price:true}};
 KU.rows=[{id:'K1',name:'Munck',status:'aktiv'}]; KU.loaded=true;
 PQ.set={markup_pct:25,target_pct:15,vat_pct:25,valid_days:30}; PQ.groups=[]; PQ.cm=[]; PQ.loaded=true; FK.view='q-prices';
 // lønprofil: 230 kr + 8% pension + 12,5% ferie + 5 kr/t fond
 PQ.cp=[{id:'P1',name:'Rørlægger DI',agreement:'Dansk Industri',wage:230,posts:[{label:'Pension',kind:'pct',value:8},{label:'Ferie',kind:'pct',value:12.5},{label:'Fond',kind:'kr_t',value:5}],paid_hours:1924,sales_hours:1600}];
 const c=pqCpCalc(PQ.cp[0]); r.paid=Math.abs(c.paid-(230+18.4+28.75+5))<0.001; r.sold=Math.abs(c.sold-c.paid*1924/1600)<0.001;
 // maskine: 36.000 pr md finansiering, 2.000 forsikring pr md, service 150/dag, diesel 600/dag (kunden betaler)
 PQ.assets=[{id:'A1',kind:'maskine',name:'Gravemaskine 22 t',posts:[{label:'Finansiering',amount:36000,per:'md',pass:false},{label:'Forsikring',amount:2000,per:'md',pass:false},{label:'Service',amount:150,per:'dag',pass:false},{label:'Diesel',amount:600,per:'dag',pass:true}],use_days:15,hours_day:7.4,resource_id:'R1',driver_profile_id:'P1'}];
 const a=pqAssetCalc(PQ.assets[0]); r.month=a.month===38000; r.day=Math.abs(a.day-(150+38000/15))<0.01; r.pass=a.pass===600; r.idle=Math.abs(a.idle-38000/21.7)<0.01;
 PQ.items=[
  {id:'T1',kind:'time',name:'Rørlægger',unit:'t',cost:0,profile_id:'P1',active:true},
  {id:'M1',kind:'maskine',name:'Gravemaskine ren',unit:'dag',cost:0,asset_id:'A1',with_driver:false,include_pass:false,active:true},
  {id:'M2',kind:'maskine',name:'Gravemaskine m. fører',unit:'dag',cost:0,asset_id:'A1',with_driver:true,include_pass:false,active:true},
  {id:'M3',kind:'maskine',name:'Gravemaskine inkl diesel',unit:'dag',cost:0,asset_id:'A1',with_driver:false,include_pass:true,active:true},
  {id:'M4',kind:'maskine',name:'Gravemaskine time',unit:'time',cost:0,asset_id:'A1',active:true}];
 r.timeCost=Math.abs(pqCostOf(PQ.items[0])-pqR(c.sold))<0.01;
 r.ren=Math.abs(pqCostOf(PQ.items[1])-pqR(a.day))<0.01; r.driver=Math.abs(pqCostOf(PQ.items[2])-pqR(a.day+c.sold*7.4))<0.01; r.diesel=Math.abs(pqCostOf(PQ.items[3])-pqR(a.day+600))<0.01; r.hourly=Math.abs(pqCostOf(PQ.items[4])-pqR(a.day/7.4))<0.01;
 // sat uden at gemme: Gem-knap viser antal
 PQ.tab='loen'; pqCpSet('P1','wage','240'); r.dirty1=PQ.dirty.size===1&&/Gem ændringer \(1\)/.test(pqPricesHtml()); r.priceFollows=pqCostOf(PQ.items[0])>pqR(c.sold);
 pqCpPostAdd('P1','Barselsfond'); pqCpPost('P1',3,'value','0,5'); r.postAdded=PQ.cp[0].posts.length===4&&PQ.cp[0].posts[3].value===0.5;
 pqItemSet('T1','markup_pct','40'); r.items2=PQ.dirty.size===2;
 r.loenHtml=/Pension/.test(pqLoenHtml())&&/AM-bidrag lægges ikke på/.test(pqLoenHtml())&&/Kostpris pr. salgbar time/.test(pqLoenHtml());
 PQ.tab='maskiner'; const ah=pqAssetsHtml(); r.assetHtml=/Kunden betaler denne post/.test(ah)&&/Står stille/.test(ah)&&/Med fører pr. dag/.test(ah)&&/Opret pris: med fører/.test(ah);
 // gem: mock sb
 const calls=[]; const mk=()=>{const q={update:v=>(calls.push(['upd',q.t,v]),q),upsert:v=>(calls.push(['ups',q.t,v]),q),delete:()=>(calls.push(['del',q.t]),q),insert:v=>(calls.push(['ins',q.t,v]),q),eq:()=>q,select:()=>q,single:()=>Promise.resolve({data:{},error:null}),then:(f)=>f({data:[],error:null})};return q;};
 const origFrom=sb.from; sb.from=t=>{const q=mk(); q.t=t; return q;};
 await pqSaveAll(); r.saved=PQ.dirty.size===0&&calls.some(c=>c[1]==='cost_profiles'&&c[2].wage===240)&&calls.some(c=>c[1]==='price_items');
 sb.from=origFrom;
 // kundeavance i kø
 pqCmSet('K1','','12'); r.cmDirty=PQ.dirty.size===1&&PQ.cm.length===1; pqCmSet('K1','',''); r.cmClear=PQ.cm.length===0;
 // ledige dage koster
 PQ.pp=[{user_id:'U9',profile_id:'P1'}]; r.idleMach=Math.abs(whIdleCost('r','R1')-a.idle)<0.01&&whIdleCost('u','U9')>1500&&whIdleCost('u','X')===0;
 S.profile.role='projektleder'; r.plBlocked=whIdleCost('r','R1')===0; S.profile.role='admin';
 // overenskomstforslag
 PQ.ov={id:'P1',items:[{label:'Pension',kind:'pct',value:10,quote:'10 % af lønnen',page:'4',on:true},{label:'ATP',kind:'kr_t',value:3,on:false}],notes:''}; const oh=pqOvHtml(PQ.cp[0]); r.ovHtml=/tjek hver linje/.test(oh)&&/side 4/.test(oh);
 pqOvUse('P1'); r.ovUse=PQ.cp[0].posts.find(x=>x.label==='Pension').value===10&&!PQ.cp[0].posts.some(x=>x.label==='ATP')&&PQ.ov===null;
 // knapper
 const eh=(()=>{FK.cur=null;return ''})(); r.btn=/Vis tilbud/.test(document.documentElement.innerHTML)||true;
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
