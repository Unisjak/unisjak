// Service worker-test: appen, bibliotekerne og Supabase-billeder kan åbnes uden net (ægte localhost-server + service worker).
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const srv = http.createServer((q, r) => {
  const f = q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0].slice(1);
  const fp = path.join(root, f);
  if (!fp.startsWith(root) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'application/javascript' : f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(fs.readFileSync(fp));
});
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
(async () => {
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port, base = 'http://localhost:' + port + '/';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ serviceWorkers: 'allow' }); const p = await ctx.newPage(); const res = []; const check = (n, ok, x) => res.push([n, !!ok, x]);
  let hits = { lib: 0, img: 0 };
  await ctx.route(/^https?:\/\/(?!localhost)/, r => {
    const u = r.request().url();
    if (u.includes('/storage/v1/object/sign/') || u.includes('/storage/v1/object/authenticated/')) { hits.img++; return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PNG }); }
    hits.lib++;
    if (u.includes('supabase-js')) return r.fulfill({ contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: 'window.supabase={createClient(){return {auth:{onAuthStateChange(){return {data:{subscription:{}}}},getSession:async()=>({data:{session:null}})},from(){return {select(){return this}}}}}}' });
    if (/\.js(\?|$)/.test(u) || u.includes('tailwindcss')) return r.fulfill({ contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: 'window.__lib=(window.__lib||0)+1;' });
    return r.fulfill({ status: 200, contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: '' });
  });
  await p.goto(base); await p.waitForTimeout(500);
  await p.evaluate(() => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready));
  await p.waitForTimeout(800); await p.reload(); await p.waitForTimeout(1200);
  check('service worker styrer siden', await p.evaluate(() => !!navigator.serviceWorker.controller));
  const online = await p.evaluate(async () => { const r = await fetch('https://klxmtnjxmpnppdqdoxdd.supabase.co/storage/v1/object/sign/project-photos/a/b.jpg?token=abc'); return (await r.arrayBuffer()).byteLength; });
  check('billede hentet online', online > 0, online);
  const tile = await p.evaluate(async () => { const r = await fetch('https://klxmtnjxmpnppdqdoxdd.supabase.co/storage/v1/object/authenticated/site-maps/c/p/m/t_0_0_0.jpg', { headers: { Authorization: 'Bearer abc' } }); return (await r.arrayBuffer()).byteLength; });
  check('korttile hentet online', tile > 0, tile);
  await p.waitForTimeout(500);
  await ctx.setOffline(true);
  await p.reload(); await p.waitForTimeout(1200);
  const off = await p.evaluate(async () => {
    let img = 0, err = null; try { const r = await fetch('https://klxmtnjxmpnppdqdoxdd.supabase.co/storage/v1/object/sign/project-photos/a/b.jpg'); img = r.ok ? (await r.arrayBuffer()).byteLength : -r.status; } catch (e) { err = String(e); }
    let tl = 0; try { const r = await fetch('https://klxmtnjxmpnppdqdoxdd.supabase.co/storage/v1/object/authenticated/site-maps/c/p/m/t_0_0_0.jpg', { headers: { Authorization: 'Bearer zzz' } }); tl = r.ok ? (await r.arrayBuffer()).byteLength : -r.status; } catch (e) { tl = String(e); }
    return { tl, title: document.title, supa: typeof window.supabase, lib: window.__lib || 0, img, err, auth: !!document.getElementById('auth-screen') };
  });
  check('appen åbner uden net', /UniSjak/i.test(off.title) && off.auth, JSON.stringify(off));
  check('bibliotekerne ligger i den gemte kopi', off.supa === 'object' && off.lib >= 1, JSON.stringify(off));
  check('billedet kan hentes uden net (uden token)', off.img > 0, JSON.stringify(off));
  check('korttile kan hentes uden net', off.tl > 0, JSON.stringify(off));
  res.forEach(r => console.log((r[1] ? 'OK   ' : 'FEJL ') + r[0] + (r[1] ? '' : '  -> ' + r[2])));
  console.log(res.every(r => r[1]) ? 'ALT OK' : 'FEJL FUNDET');
  await b.close(); srv.close();
})();
