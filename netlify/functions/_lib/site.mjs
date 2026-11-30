// Henter og læser en virksomheds hjemmeside (forside + evt. Om os / Ydelser / Kontakt). Kun offentlige sider, kort timeout.
const GENERIC = new Set(['info', 'kontakt', 'post', 'mail', 'kontor', 'office', 'salg', 'hello', 'hej', 'firmapost', 'kontakt-os']);
export const SPECIALTIES = ['kloakrenovering', 'kloak', 'omfangsdræn', 'dræn', 'afløb', 'regnvand', 'rørlægning', 'spildevand', 'tv-inspektion', 'slamsugning', 'jordarbejde', 'gravearbejde', 'udgravning', 'belægning', 'brolægning', 'asfalt', 'beton', 'støbning', 'fundamenter', 'murerarbejde', 'murer', 'facade', 'tegl', 'pudsning', 'flisearbejde', 'anlægsgartner', 'havearbejde', 'terrasse', 'indkørsel', 'nedrivning', 'entreprenør', 'totalentreprise', 'tømrer', 'tagrenovering', 'VVS', 'fjernvarme', 'vandledninger', 'ledningsanlæg'];
export function safeUrl(u) {
  try { const x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u); const h = x.hostname.toLowerCase();
    if (!/^https?:$/.test(x.protocol) || !h.includes('.') || /^(localhost|\d+\.\d+\.\d+\.\d+|\[)/.test(h) || /\.(local|internal|lan)$/.test(h)) return null; return x; } catch { return null; }
}
async function get(url) {
  try { const r = await fetch(url, { headers: { 'User-Agent': 'UniSjakBot/1.0 (+https://unisjak.dk)', Accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(4500) });
    if (!r.ok || !/html/i.test(r.headers.get('content-type') || 'html')) return ''; return (await r.text()).slice(0, 400_000); } catch { return ''; }
}
const text = h => h.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&oslash;/gi, 'ø').replace(/&aelig;/gi, 'æ').replace(/&aring;/gi, 'å').replace(/\s+/g, ' ').trim();
export function parseSite(htmls) {
  const all = htmls.join('\n'), emails = new Set();
  for (const m of all.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) { const e = m[0].toLowerCase().replace(/\.$/, ''); if (!/\.(png|jpg|jpeg|gif|svg|webp)$/.test(e) && !/(sentry|wixpress|example\.)/.test(e)) emails.add(e); }
  const generic = [...emails].find(e => GENERIC.has(e.split('@')[0])) || '';
  const cvr = (text(all).match(/\bCVR[\s\-:.nr]*?(\d{2}\s?\d{2}\s?\d{2}\s?\d{2})\b/i) || [])[1];
  const t = text(all), low = t.toLowerCase(), spec = [];
  for (const k of SPECIALTIES) if (low.includes(k.toLowerCase()) && !spec.some(s => s.includes(k.toLowerCase()) || k.toLowerCase().includes(s))) spec.push(k.toLowerCase());
  return { email: generic, cvr: cvr ? cvr.replace(/\s/g, '') : '', specialties: spec.slice(0, 3), snippet: t.slice(0, 1200) };
}
export async function readSite(website) {
  const u = safeUrl(website); if (!u) return null;
  const home = await get(u.href); if (!home) return null;
  const pages = [home], seen = new Set([u.href]);
  for (const m of home.matchAll(/href=["']([^"'#]+)["']/gi)) {
    if (pages.length >= 3) break;
    if (!/(om-?os|about|ydelser|services|kontakt|contact)/i.test(m[1])) continue;
    try { const x = new URL(m[1], u); if (x.hostname !== u.hostname || seen.has(x.href)) continue; seen.add(x.href); const h = await get(x.href); if (h) pages.push(h); } catch {}
  }
  return parseSite(pages);
}
