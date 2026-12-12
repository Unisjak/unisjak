const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={}; window.show=()=>{};
 S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'}; S.company={name:'Torben VVS',modules:{invoice:true,price:true}};
 r.on=priceOn();
 KU.rows=[{id:'K1',name:'Munck',status:'aktiv',payment_days:30},{id:'K2',name:'Loxam',status:'aktiv'}]; KU.loaded=true;
 PQ.set={markup_pct:25,target_pct:15,vat_pct:25,valid_days:30};
 PQ.groups=[{id:'G1',name:'Rør',markup_pct:20},{id:'G2',name:'Fittings',markup_pct:35}];
 PQ.items=[{id:'I1',kind:'vare',name:'PE-rør 110',unit:'m',cost:40,markup_pct:null,group_id:'G1',item_no:'R110',active:true},{id:'I2',kind:'vare',name:'Bøjning 45',unit:'stk',cost:100,markup_pct:50,group_id:'G2',active:true},{id:'I3',kind:'time',name:'Rørlægger',unit:'t',cost:420,markup_pct:null,group_id:null,active:true}];
 PQ.cm=[{id:'M1',customer_id:'K1',group_id:null,markup_pct:15},{id:'M2',customer_id:'K1',group_id:'G2',markup_pct:30}];
 r.stdMarkup=pqMarkup(PQ.items[2],'').pct===25; r.group=pqMarkup(PQ.items[0],'').pct===20; r.own=pqMarkup(PQ.items[1],'').pct===50;
 r.custAll=pqMarkup(PQ.items[0],'K1').pct===15&&/Munck/.test(pqMarkup(PQ.items[0],'K1').src); r.custGroup=pqMarkup(PQ.items[1],'K1').pct===30; r.otherCust=pqMarkup(PQ.items[0],'K2').pct===20;
 r.num=pqNum('1.234,50')===1234.5&&pqNum('38,5')===38.5&&pqNum('38.5')===38.5&&pqNum('15 %')===15&&pqNum('')===null;
 PQ.loaded=true; pqNew(); const Q=PQ.cur; Q.customer_id='K2'; pqAddItem('I1'); pqAddItem('I2'); pqAddItem('I3');
 r.lines=Q.lines.length===3&&Q.lines[0].price===48&&Q.lines[1].price===150&&Q.lines[2].price===525;
 pqSetCustomer('K1'); r.custRecalc=Q.lines[0].price===46&&Q.lines[1].price===130&&Q.lines[2].price===483;
 pqLineSet(0,'price','50'); r.manualPrice=Q.lines[0].manual===true&&Math.abs(Q.lines[0].markup_pct-25)<0.01; pqSetCustomer('K2'); r.manualKept=Q.lines[0].price===50;
 Q.lines[0].qty=10; Q.lines[1].qty=2; Q.lines[2].qty=8; const s=pqSums(Q.lines,25); r.sums=Math.abs(s.sales-(500+300+4200))<0.01&&Math.abs(s.cost-(400+200+3360))<0.01&&Math.abs(s.vat-1250)<0.01;
 pqTarget('6000'); r.target=Math.abs(pqSums(Q.lines,25).sales-6000)<0.5;
 const h=pqEditHtml(); r.edit=/Din fortjeneste/.test(h)&&/Avance %/.test(h)&&/Ønsket totalpris/.test(h)&&/Tilpasset ønsket totalpris/.test(h);
 PQ.pick=true; PQ.kind='time'; r.picker=/Rørlægger/.test(pqPickerHtml())&&!/PE-rør/.test(pqPickerHtml());
 // PDF må ikke indeholde kostpris/avance
 let cap=[]; const origSave=window.saveBytes; window.saveBytes=()=>{}; const origNew=window.bizPdf; window.bizPdf=(o)=>{cap.push(JSON.stringify(o)); return new Uint8Array();};
 pqPdf(); const dump=cap.join('|'); r.pdfClean=!/Kostpris|Avance|fortjeneste|\b420\b/i.test(dump)&&/I alt med moms/.test(dump);
 r.dump=dump.slice(0,600); window.bizPdf=origNew; window.saveBytes=origSave;
 // oversigt
 PQ.quotes=[{id:'Q1',no:1,customer_id:'K1',title:'Kloak',status:'sendt',vat_pct:25,sent_at:new Date(Date.now()-9*864e5).toISOString()},{id:'Q2',no:2,customer_id:'K2',title:'Fjernvarme',status:'godkendt',vat_pct:25},{id:'Q3',no:3,customer_id:'K2',title:'x',status:'kladde',vat_pct:25}];
 PQ.lines=[{quote_id:'Q1',qty:10,cost:100,price:120},{quote_id:'Q2',qty:1,cost:1000,price:1100},{quote_id:'Q3',qty:1,cost:10,price:11}];
 const ov=pqOverviewHtml(); r.over=/Tilbud i luften/.test(ov)&&/følg op/.test(ov)&&/Godkendt, ikke faktureret/.test(ov)&&/Nyt tilbud/.test(ov)&&/Afventer svar over 7 dage/.test(ov);
 PQ.status='sendt'; r.filter=/#1 ·/.test(pqOverviewHtml())&&!/#2 ·/.test(pqOverviewHtml());
 pqImpRead(csvParse('Navn;Enhed;Kostpris;Avance;Gruppe\nPE-rør 63;m;12,50;;Rør\nVentil;stk;80;40;Fittings')); r.imp=PQ.imp&&PQ.imp.rows.length===2&&PQ.imp.rows[0].cost===12.5&&PQ.imp.rows[1].markup_pct===40;
 PQ.acc=null; const ph0=pqPricesHtml(); r.pricesHtml=/Varer og priser/.test(ph0)&&/Kost /.test(ph0)&&/pq-acc/.test(ph0); PQ.tab='kunder'; PQ.acc=null; r.custClosed=!/Alle varer %/.test(pqPricesHtml()); PQ.acc='cu'+KU.rows[0].id; r.custTab=/Alle varer %/.test(pqPricesHtml()); PQ.tab='grupper'; PQ.acc='std'; r.grpTab=/Mål for fortjeneste/.test(pqPricesHtml()); PQ.acc=null;
 { const sv=PQ.assets, sr=PQ.res, sp=PQ.pp, spr=S.profiles; PQ.cp=PQ.cp&&PQ.cp.length?PQ.cp:[{id:'C1',name:'Rørlægger',agreement:'Dansk Industri',wage:200,posts:[],paid_hours:1800,sales_hours:1500}];
   S.profiles=[{id:'u2',company_id:'c1',full_name:'Jan Hansen',role:'svend',active:true}]; PQ.pp=[{user_id:'u2',profile_id:PQ.cp[0].id}]; PQ.res=[{id:'R9',name:'Cat',kind:'maskine',driver_id:null}];
   PQ.assets=[{id:'A9',kind:'maskine',name:'Cat',posts:[],resource_id:'R9',use_days:20,hours_day:7.4,driver_profile_id:null}];
   const eh=pqAsEditor(PQ.assets[0]); r.drvSel=/pqAsDriver\('A9'/.test(eh)&&/Jan Hansen/.test(eh);
   const osf=sb.from.bind(sb); sb.from=tb=>tb==='plan_resources'?{update:()=>({eq:()=>({select:()=>({single:()=>Promise.resolve({data:{},error:null})})})})}:osf(tb);
   await pqAsDriver('A9','u2'); sb.from=osf; r.drvSet=PQ.res[0].driver_id==='u2'&&PQ.assets[0].driver_profile_id===PQ.cp[0].id;
   PQ.assets[0].driver_profile_id=null; pqDriverSync(); r.drvSync=PQ.assets[0].driver_profile_id===PQ.cp[0].id;
   PQ.assets=[{id:'B1',kind:'bil',name:'VW Caddy',posts:[],use_days:20,hours_day:7.4}]; PQ.pp=[{user_id:'u2',profile_id:PQ.cp[0].id,car_asset_id:null}];
   r.carSel=/pqCarDriver\('B1'/.test(pqAsEditor(PQ.assets[0])); pqCarDriver('B1','u2'); r.carSet=PQ.pp[0].car_asset_id==='B1'&&PQ.assets[0].driver_profile_id===PQ.cp[0].id&&pqCarUser(PQ.assets[0])==='u2'; pqCarDriver('B1',''); r.carClr=PQ.pp[0].car_asset_id==null;
   PQ.assets=sv; PQ.res=sr; PQ.pp=sp; S.profiles=spr; }
 S.profile.role='projektleder'; r.plBlocked=!priceOn(); S.profile.role='admin';
 // moms: privat vs erhverv
 KU.rows.push({id:'K3',name:'Familien Hansen',status:'aktiv',cust_type:'b2c'}); r.incl=pqIncl('K3')===true&&pqIncl('K1')===false;
 pqNew(); const B=PQ.cur; pqSetCustomer('K3'); r.setIncl=B.vat_incl===true; pqAddItem('I1'); B.lines[0].qty=10; const sb2=pqSums(B.lines,25,true); r.b2cSums=Math.abs(sb2.cust-sb2.total)<0.01&&Math.abs(sb2.total-(B.lines[0].price*10*1.25))<0.01;
 const eh=pqEditHtml(); r.b2cEdit=/I alt inkl\. moms/.test(eh)&&/Heraf moms/.test(eh)&&/inkl\. moms<\/p>/.test(eh)&&/Ønsket totalpris inkl\. moms/.test(eh)&&/Privatkunde: tilbuddet viser priser inkl\. moms/.test(eh);
 pqTarget('1000'); r.b2cTarget=Math.abs(pqSums(B.lines,25,true).total-1000)<0.5;
 let cap2=[]; window.saveBytes=()=>{}; window.bizPdf=(o)=>{cap2.push(JSON.stringify(o)); return new Uint8Array();}; pqPdf(); const d2=cap2.join('|'); r.b2cPdf=/Pris inkl\. moms/.test(d2)&&/Heraf moms/.test(d2)&&/I alt inkl\. moms/.test(d2)&&!/Kostpris|Avance/i.test(d2);
 pqSetCustomer('K1'); r.b2bBack=B.vat_incl===false; r.listTag=/inkl\. moms|ekskl\. moms/.test(pqOverviewHtml());
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
