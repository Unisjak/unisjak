const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
const CSS = '.flex{display:flex}.hidden{display:none}@media(min-width:768px){.md\\:flex{display:flex}.md\\:hidden{display:none}.md\\:block{display:block}}';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{
 const o={};
 S.profile={id:'u1',role:'admin',company_id:'c1',name:'Test'};S.company={id:'c1',industry:'haandvaerk',modules:{plan:'skov'}};
 S.projects=[{id:'p1',name:'Afd. 12',case_number:'RS-12',company_id:'c1'}];S.currentProject='p1';
 SK.at=Date.now(); o.on=skovOn(); applyIndustry(); const vis=ids=>ids.filter(i=>{const e=document.getElementById(i);return e&&e.style.display!=='none'}); o.navM=vis(['nav-conv','nav-home','nav-ks','nav-timer','nav-materials','nav-tasks','nav-cal','nav-contacts','nav-conv','nav-plan','nav-map','nav-skov','nav-skmap','nav-skkon','nav-skpkt']); o.navP=vis(['pc-nav-overview','pc-nav-timers','pc-nav-ks','pc-nav-materials','pc-nav-skov','pc-nav-skmap','pc-nav-skkon','pc-nav-skpkt']); o.body=document.body.classList.contains('skov-mode'); o.kpi=getComputedStyle(document.getElementById('pc-kpis')).display; o.view=S.pcView; o.tab=S.mobTab; switchPcView('overview'); o.redir=S.pcView; switchPcView('skpkt'); o.title=document.getElementById('pc-header-title').textContent; o.pcnav=document.getElementById('pc-nav-skpkt').className.includes('sidebar-active'); o.place=placeW();
 S.projects=[{id:'p1',name:'Afd. 12',case_number:'RS-12',company_id:'c1'},{id:'p2',name:'Afd. 13',company_id:'c1'}];
 SK.info={p1:{project_id:'p1',entreprenor:'Skovdrift ApS'},p2:{project_id:'p2'}};
 S.sharedCos=[{project_id:'p1',company_id:'x1',status:'active'},{project_id:'p2',company_id:'x1',status:'active'}];
 S.sharedList=[{project_id:'p1',role:'owner',other_company_id:'x1',owner_name:'Birn Transport'},{project_id:'p2',role:'owner',other_company_id:'x1',owner_name:'Birn Transport'}];
 S.sharedParts=[{project_id:'p1',company_id:'x1',user_id:'a'},{project_id:'p1',company_id:'x1',user_id:'b'}];
 const all=skAll(); o.ents=all.map(r=>r.entr).join('|');
 const g=skGroups(all,'entr'); o.groups=g.map(x=>x.k+':'+x.n+':'+x.ppl+':'+x.inv).join('|');
 SK.f.entr='Birn Transport'; o.filt=skFilt(all).length; SK.f.entr='';
 SK.tab='ov'; SK.view='entr'; const h=skOvHtml(); o.cards=(h.match(/data-act="skov-ent"/g)||[]).length; o.hasBirn=h.includes('Birn Transport')&&h.includes('Inviteret');
 return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})()