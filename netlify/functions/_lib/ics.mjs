// Bygger en iCalendar-fil (RFC 5545) ud fra begivenheder fra databasefunktionen cal_feed.
const esc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const utc = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const day = s => String(s).slice(0, 10).replace(/-/g, '');
const nextDay = s => { const d = new Date(String(s).slice(0, 10) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
// Linjer må højst være 75 oktetter: fold ved 73 tegn (sikkert også med æøå), fortsættelseslinjer starter med mellemrum
function fold(line) {
  const out = []; let cur = '', bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > (out.length ? 72 : 74)) { out.push(cur); cur = ''; bytes = 0; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.map((l, i) => (i ? ' ' : '') + l).join('\r\n');
}
export function buildIcs(name, events, now = new Date()) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UniSjak//Kalender//DA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:' + esc('UniSjak – ' + (name || '')), 'X-WR-TIMEZONE:Europe/Copenhagen', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  for (const e of Array.isArray(events) ? events : []) {
    if (!e || !e.uid || !e.title) continue;
    const v = ['BEGIN:VEVENT', 'UID:' + esc(e.uid) + '@unisjak.dk', 'DTSTAMP:' + utc(now), 'SUMMARY:' + esc(e.title)];
    if (e.start) {
      const s = new Date(e.start); if (isNaN(s)) continue;
      const en = e.end && !isNaN(new Date(e.end)) ? new Date(e.end) : new Date(s.getTime() + 3600_000);
      v.push('DTSTART:' + utc(s), 'DTEND:' + utc(en));
    } else if (e.date) {
      if (!/^\d{4}-\d{2}-\d{2}/.test(String(e.date))) continue;
      v.push('DTSTART;VALUE=DATE:' + day(e.date), 'DTEND;VALUE=DATE:' + nextDay(e.date), 'TRANSP:TRANSPARENT');
    } else continue;
    if (e.loc) v.push('LOCATION:' + esc(e.loc));
    if (e.desc) v.push('DESCRIPTION:' + esc(e.desc));
    v.push('END:VEVENT'); L.push(...v);
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}
