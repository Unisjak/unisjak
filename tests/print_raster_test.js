const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const smoke = fs.readFileSync(__dirname + '/smoke.js', 'utf8');
const FAKE = smoke.match(/const FAKE_SUPABASE = `([\s\S]*?)`;\n\n\(async/)[1];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://')) return r.continue(); if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', body: FAKE }); if (u.endsWith('.js') || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', body: 'window.L=undefined;' }); return r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await p.goto('file:///home/claude/unisjak/index.html');await p.waitForTimeout(1500);
const o=await p.evaluate(async()=>{
 S.session={user:{id:'u1'}}; S.profile={id:'u1',role:'admin',company_id:'c1',full_name:'Morten',active:true}; S.company={id:'c1',name:'Munck Havne og Anlæg'};
 const par=document.createElement('div'); par.style.cssText='position:fixed;left:0;top:0;width:1000px;height:700px'; document.body.appendChild(par);
 const el=document.createElement('div'); el.id='map-canvas'; el.style.cssText='width:1000px;height:700px'; par.appendChild(el);
 window.L={point:(x,y)=>({x,y}),DomEvent:{disableClickPropagation(){},disableScrollPropagation(){}}};
 const mk=(x0,y0,x1,y1,ci)=>({t:0,li:0,ci,z:0,ty:0,r:0,bk:-1,px:Float64Array.from([x0,x1,x1]),py:Float64Array.from([y0,y1,y0+5]),x0:Math.min(x0,x1),x1:Math.max(x0,x1),y0:Math.min(y0,y1,y0+5),y1:Math.max(y0,y1,y0+5)});
 const tx=(t,x,y)=>({t:1,li:0,ci:0,ty:0,bk:-1,x,y,sz:4,rot:0.3,tx:t,x0:x,x1:x+40,y0:y,y1:y+8});
 const items=[mk(100,100,600,400,0),mk(100,400,700,100,1),tx('Brønd 85004 Ø1000',300,250),tx('85005',500,300),{t:2,li:0,ci:0,ty:0,bk:-1,x:400,y:200,x0:400,x1:400,y0:200,y1:200}];
 const map={getZoom:()=>0,getMinZoom:()=>-4,getMaxZoom:()=>2,on(){},off(){},containerPointToLatLng:a=>({lng:a[0]*1.0,lat:-a[1]*1.0}),setZoomAround(){},getSize:()=>({x:1000,y:700})};
 MP.map=map; MP.vec={items,L:['TA_G_RGN_BronT'],C:['#000000','#0000ff'],T:[''],B:[],k:2,H:1000,ox:0,oy:0,hidden:new Set(),map,sel:null,sched(){}};
 MP.list=[{id:'m1',name:'Situationsplan kloak',version:'Rev. B',width:1000,height:700,tiles:null}]; MP.cur='m1'; S.currentProject='p1'; S.projects=[{id:'p1',name:'E45 Kolding',case_number:'1234'}];
 PR.on=true; PR.title=''; PR.size='a4'; PR.land=false; PR.sel={x0:100,y0:50,x1:700,y1:450}; MP.vec=null;
 const c=document.createElement('canvas'); c.width=1000;c.height=700; const g=c.getContext('2d'); g.fillStyle='#8cf'; g.fillRect(0,0,1000,700); g.fillStyle='#000'; g.fillRect(400,300,200,100);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));
 sb.storage={from:()=>({download:async()=>({data:blob,error:null})})};
 const r=await prBuild(); let s=''; for(const b of r.bytes) s+=String.fromCharCode(b);
 return {len:r.bytes.length,name:r.name,head:s.slice(0,8),has:{ma:/Måle|M\\345le/.test(s),a3:/1190\.55/.test(s)},b64:btoa(s)}});
require('fs').writeFileSync('/tmp/print_raster.pdf',Buffer.from(o.b64,'base64')); delete o.b64; console.log(JSON.stringify(o),errs);await b.close()})()