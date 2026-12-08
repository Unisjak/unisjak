const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{
 const o={}; const db={cu:[{id:'k1',name:'Gammel ApS',cvr:'11112222',status:'aktiv',kind:'kunde',payment_days:14,ext_no:'100'}],inv:[],il:[],te:[{project_id:'p1',work_date:'2026-11-03',user_id:'u1',hours:7.5,is_extra:false,notes:'x'},{project_id:'p1',work_date:'2026-11-04',user_id:'u1',hours:4,is_extra:false},{project_id:'p1',work_date:'2026-11-05',user_id:'u1',hours:2,is_extra:true}],mu:[{project_id:'p1',name:'Rør 50',qty:3,unit:'stk',item_no:'R50',used_on:'2026-11-03'},{project_id:'p1',name:'Rør 50',qty:2,unit:'stk',item_no:'R50',used_on:'2026-11-06'}]};
 const q=(t)=>{const st={t,op:'select',pl:null,f:{}};const api={select(){return api},single(){st.single=true;return api},eq(k,v){st.f[k]=v;return api},gte(){return api},lte(){return api},in(){return api},order(){return api},limit(){return api},insert(x){st.op='insert';st.pl=x;return api},update(x){st.op='update';st.pl=x;return api},delete(){st.op='delete';return api},
  then(res,rej){let d=[];const T={customers:'cu',invoices:'inv',invoice_lines:'il',time_entries:'te',material_usage:'mu'}[t];const a=db[T]||[];
   if(st.op==='select')d=a.slice();
   if(st.op==='insert'){const arr=Array.isArray(st.pl)?st.pl:[st.pl];d=arr.map((x,i)=>Object.assign({id:t[0]+(a.length+i+1)+'_'+Math.random().toString(36).slice(2,5),created_at:new Date().toISOString()},x));a.push(...d);if(!Array.isArray(st.pl))d=d[0]}
   if(st.op==='update'){const i=a.findIndex(x=>x.id===st.f.id);if(i>=0){Object.assign(a[i],st.pl);d=a[i]}}
   if(st.op==='delete'){db[T]=a.filter(x=>!Object.entries(st.f).every(([k,v])=>x[k]===v));d=null}
   return Promise.resolve({data:d,error:null}).then(res,rej)}};return api};
 sb.auth.getSession=async()=>({data:{session:{access_token:'t'}}}); Object.assign(sb,{from:q}); window.confirm=()=>true;
 S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'Test',active:true};
 S.company={id:'c1',name:'Birn',industry:'haandvaerk',modules:{}};
 S.projects=[{id:'p1',company_id:'c1',name:'Hovedgade',case_number:'1001',status:'aktiv',customer_id:'k1'}];S.currentProject='p1';
 applyIndustry(); renderChrome(); o.offByDefault=!invOn();
 S.company.modules={invoice:true}; o.onWhenTicked=invOn();
 switchPcView('kunder'); await new Promise(r=>setTimeout(r,300)); const root=()=>document.getElementById('ku-root-pc'); const eroot=()=>document.getElementById('fk-root-pc');
 o.btns=!!root().querySelector('[data-act="ku-import"]')&&!document.querySelector('#ku-root-pc [data-act="inv-list"]'); renderChrome(); o.navFak=document.getElementById('pc-nav-fak').style.display!=='none'; switchPcView('fak'); await new Promise(r=>setTimeout(r,400)); const fr=()=>document.getElementById('fk-root-pc'); o.startShown=/Klar til fakturering/.test(fr().textContent); o.sum=JSON.stringify((FK.sum||[]).map(g=>[g.pid,g.h,g.mat])); o.fromBtn=!!fr().querySelector('[data-act="inv-from"]'); window.saveBytes=(b,m,f)=>{window.__h=[new TextDecoder().decode(b),f]}; FK.ex={from:'2026-11-01',to:'2026-11-30'}; await fkHours(); o.hours=(window.__h||[''])[0].split('\n').length;
 // import
 const csv='Kundenr.;Navn;CVR-nr;E-mail;Betalingsfrist\n200;Ny Kunde A/S;DK 12345678;a@b.dk;Netto 30 dage\n100;Gammel ApS;11112222;;\n201;"Ny, Anden";;x@y.dk;8';
 const rows=csvParse(csv); o.rows=rows.length; o.guess=kiGuess(rows[0]).join(',');
 KU.view='import'; kiLoad(rows); const P=kiPlan(); o.plan=P.news.length+'/'+P.dups.length;
 await kiGo(); o.imported=db.cu.length+'/'+db.cu[1].cvr+'/'+db.cu[1].payment_days+'/'+db.cu[1].ext_no+'/'+db.cu[2].name;
 KU.view=''; kuRender();
 // faktura
 await fkFromProject('p1'); o.fromDraft=FK.cur.lines.length+'/'+FK.cur.customer_id; FK.view='edit';
 FK.cur=invNewDraft(); FK.cur.period_from='2026-11-01'; FK.cur.period_to='2026-11-30'; invSetProject('p1'); o.cust=FK.cur.customer_id; o.ref=FK.cur.reference;
 await invBuild(); o.lines=FK.cur.lines.map(l=>l.kind+':'+l.qty+l.unit).join('|');
 invSet('invoice_date','2026-12-01'); o.due=FK.cur.due_date;
 FK.view='edit'; fkRender(); o.editShown=/Gem kladde/.test(eroot().textContent)&&/Fil til regnskab/.test(eroot().textContent);
 let got=null; window.saveBytes=(b,m,f)=>{got=[b,m,f]};
 await invCsv(); const t=new TextDecoder().decode(got[0]); o.csvRows=t.split('\n').length; o.csv1=t.split('\n')[1]; o.status=FK.cur.status; o.saved=db.inv.length+'/'+db.il.length;
 await invPdf(); o.pdf=got[1]+'/'+(got[0].length>500);
 o.optinKept=JSON.stringify(S.company.modules);
 return o;});
console.log(JSON.stringify(r,null,1),errs);await b.close();})();