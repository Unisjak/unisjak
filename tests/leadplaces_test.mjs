import assert from 'node:assert';
process.env.SUPABASE_URL='https://x.supabase.co'; process.env.SUPABASE_ANON_KEY='a'; process.env.SUPABASE_SERVICE_ROLE_KEY='s'; process.env.GOOGLE_PLACES_API_KEY='g';
const { default: h, empRange, sizeOk } = await import('../netlify/functions/crm-leadplaces.mjs');
const { parseSite, safeUrl } = await import('../netlify/functions/_lib/site.mjs');
assert.deepEqual(empRange('10 - 19'),[10,19]); assert.equal(sizeOk('1'),false); assert.equal(sizeOk('5'),true); assert.equal(sizeOk('50 - 99'),false); assert.equal(sizeOk(''),true);
const ps=parseSite(['<a href="mailto:Info@Hansen-Kloak.dk">x</a> peter@hansen-kloak.dk <p>Kloakrenovering, omfangsdræn og belægning. CVR-nr. 11 11 11 11</p>']);
assert.equal(ps.email,'info@hansen-kloak.dk'); assert.equal(ps.cvr,'11111111'); assert.deepEqual(ps.specialties,['kloakrenovering','omfangsdræn','belægning']);
assert.equal(safeUrl('http://localhost/x'),null); assert.equal(safeUrl('http://127.0.0.1'),null); assert.ok(safeUrl('hansen.dk'));
const calls=[]; let draftBody=null;
const R=(b,st=200,hd={})=>new Response(typeof b==='string'?b:JSON.stringify(b),{status:st,headers:{'content-type':'application/json',...hd}});
globalThis.fetch=async (u,o={})=>{ u=String(u); calls.push([u,o.method||'GET']);
  if(u.includes('/auth/v1/user')) return R({id:'u1'});
  if(u.includes('profiles?')) return R([{active:true,is_superadmin:true}]);
  if(u.includes('places.googleapis.com')) return R({places:[{id:'p1',displayName:{text:'Hansen Kloak ApS'},formattedAddress:'Vej 1, 8900 Randers C',websiteUri:'https://hansen-kloak.dk'}]});
  if(u.startsWith('https://hansen-kloak.dk')) return new Response('<html>Kloakrenovering og omfangsdræn. CVR 11111111 <a href="/kontakt">k</a> info@hansen-kloak.dk</html>',{headers:{'content-type':'text/html'}});
  if(u.includes('cvrapi.dk')){ let q=decodeURIComponent(u.split('search=')[1]); q=({'Beskyttet ApS':'22222222','Frisør ApS':'33333333','Alene ApS':'44444444'})[q]||q;
    const base={city:'Randers C',zipcode:'8900',industrycode:'422100',employees:'10 - 19'};
    if(q==='11111111') return R({...base,vat:11111111,name:'Hansen Kloak ApS',email:'cvr@hansen.dk'});
    if(q==='22222222') return R({...base,vat:22222222,name:'Beskyttet ApS',protected:true,phone:'12345678'});
    if(q==='33333333') return R({...base,vat:33333333,name:'Frisør ApS',industrycode:'960200',email:'f@f.dk'});
    if(q==='44444444') return R({...base,vat:44444444,name:'Alene ApS',employees:'1',email:'a@a.dk'});
    return R({error:'NOT_FOUND'}); }
  if(u.includes('agent_queue?agent=eq.leadfinder')) return R([],200,{'content-range':'0-0/0'});
  if(u.includes('/rest/v1/crm_accounts?')||u.includes('crm_contacts?')||u.includes('mail_suppressions')) return R([]);
  if(u.endsWith('/crm_accounts')) { calls.push(['BODY',o.body]); return R([{id:'acc1'}],201); }
  if(u.includes('/rpc/agent_queue_add')) return R('q1');
  return R([],201); };
const post=b=>h(new Request('https://x/f',{method:'POST',headers:{authorization:'Bearer t'},body:JSON.stringify(b)})).then(r=>r.json());
const s=await post({action:'search',query:'kloakmester Randers'}); assert.equal(s.candidates.length,1); assert.equal(s.candidates[0].placeId,'p1');
const j=await post({action:'process',segment:'entreprenor',candidates:[s.candidates[0],
  {placeId:'p2',name:'Beskyttet ApS',address:'Vej 2, 8900 Randers C',website:''},{placeId:'p3',name:'Frisør ApS',address:'8900 Randers C'},{placeId:'p4',name:'Alene ApS',address:'8900 Randers C'}]});
console.log(JSON.stringify(j.results));
const st=n=>j.results.find(x=>x.q===n).status;
assert.equal(st('Hansen Kloak ApS'),'udkast'); assert.equal(j.results.find(x=>x.q==='Hansen Kloak ApS').email,'info@hansen-kloak.dk');
assert.equal(st('Beskyttet ApS'),'telefon'); assert.equal(st('Frisør ApS'),'uden for branche'); assert.equal(st('Alene ApS'),'størrelse');
assert.ok(calls.some(c=>c[0]==='BODY'&&/phone_only/.test(c[1])&&/ad_protected/.test(c[1])));
assert.ok(calls.some(c=>c[0]==='BODY'&&/"specialties":\["kloakrenovering","omfangsdræn"\]/.test(c[1])));
assert.ok(!calls.some(c=>/resend|send-mail|crm-mail/i.test(c[0])),'ingen mail sendt');
console.log('LEADPLACES OK');
