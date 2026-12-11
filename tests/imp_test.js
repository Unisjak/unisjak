const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 const r={};
 const a=impParse('Navn;E-mail;Telefon;Rolle\nAnders Clausen;;12 34 56 78;Medarbejder\nMette;mette@firma.dk;;Projektleder\n;x@y.dk;;\nOle;ole;;Direktør');
 r.antal=a.length===4; r.tlf=a[0].tel.startsWith('4512345678@'); r.mail=a[1].mail==='mette@firma.dk'&&a[1].role==='projektleder'; r.utenNavn=a[2].bad===true; r.ukendt=a[3].role==='svend'&&a[3].warn.length>0;
 const b=impParse('Jan Kowalski\t\t87654321'); r.tab=b.length===1&&b[0].tel.startsWith('4587654321@');
 let created=0, phones=0; S.profile={...(S.profile||{}),role:'admin',company_id:'c1',id:'u1'};
 sb.rpc=async()=>({data:'p'+(++created)}); sb.from=()=>({update:()=>({eq:async()=>{phones++;return {}}}),select:async()=>({data:[]})});
 window.renderTeam=()=>{}; window.scheduleRender=()=>{}; S.profiles=[{id:'x',is_draft:false,company_id:'c1',role:'admin',active:true}];
 S.impRows=a; await impRun(); r.oprettet=created===3&&phones===1;
 const L=liParse(csvParse('Navn;CVR;Telefon;Segment;E-mail\nFirma A;12345678;11223344;Entreprenør;a@a.dk\nB;123;;;x\n;;;;')); r.li=L.length===2&&L[0].cvr==='12345678'&&L[0].segment==='entreprenor'&&L[1].bad===true&&L[1].warn.length===2;
 return r});
console.log(JSON.stringify(o),errs);await b.close()})()
