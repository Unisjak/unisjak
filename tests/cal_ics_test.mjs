import { buildIcs } from '/home/claude/unisjak/netlify/functions/_lib/ics.mjs';
import cal from '/home/claude/unisjak/netlify/functions/cal.mjs';
let bad = 0; const check = (n, c, x) => { if (!c) bad++; console.log((c ? 'OK   ' : 'FAIL ') + n + (c ? '' : ' -> ' + (x || ''))); };
const ics = buildIcs('Morten', [
  { uid: 'm-1', title: 'Møde, bygherre; E45', start: '2026-12-02T08:00:00+00:00', end: '2026-12-02T09:00:00+00:00', loc: 'Kolding', desc: 'Linje 1\nLinje 2 med meget lang tekst som skal foldes fordi den er længere end femoghalvfjerds tegn i alt ærligt talt æøå' },
  { uid: 'a-1', title: 'Fravær: ferie', date: '2026-12-24' }, { uid: 'bad', title: 'Uden tid' }, { title: 'uden uid', date: '2026-12-01' }], new Date('2026-11-30T12:00:00Z'));
check('T1 gyldig ramme og CRLF', ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n') && !/[^\r]\n/.test(ics));
check('T2 tidsbegivenhed i UTC', /DTSTART:20261202T080000Z/.test(ics) && /DTEND:20261202T090000Z/.test(ics));
check('T3 heldagsbegivenhed med slutdato dagen efter', /DTSTART;VALUE=DATE:20261224\r\nDTEND;VALUE=DATE:20261225/.test(ics));
check('T4 komma og semikolon escapes, linjeskift som \\n', ics.includes('SUMMARY:Møde\\, bygherre\\; E45') && ics.includes('Linje 1\\nLinje 2'));
check('T5 ugyldige begivenheder udelades', !/Uden tid/.test(ics) && !/uden uid/.test(ics) && (ics.match(/BEGIN:VEVENT/g) || []).length === 2);
check('T6 ingen linje over 75 oktetter', ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75), ics.split('\r\n').find(l => Buffer.byteLength(l) > 75));
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 's' };
const tok = 'a'.repeat(64);
const mk = feed => async (u, o) => ({ ok: true, status: 200, json: async () => feed });
let r = await cal(new Request('https://u/kalender/x.ics'), {}, { env, fetch: mk(null) });
check('T7 ugyldigt token → 404 uden databasekald', r.status === 404);
r = await cal(new Request('https://u/.netlify/functions/cal?t=' + tok + '.ics'), {}, { env, fetch: mk(null) });
check('T8 ukendt token → 404', r.status === 404);
r = await cal(new Request('https://u/.netlify/functions/cal?t=' + tok + '.ics'), {}, { env, fetch: mk({ name: 'Morten', events: [{ uid: 'a', title: 'T', date: '2026-12-01' }] }) });
const body = await r.text();
check('T9 kendt token → ics med rette headers', r.status === 200 && /text\/calendar/.test(r.headers.get('content-type')) && /SUMMARY:T/.test(body) && /noindex/.test(r.headers.get('x-robots-tag')));
let called = 0; r = await cal(new Request('https://u/kalender/zz.ics'), {}, { env, fetch: async () => { called++; return { ok: true, json: async () => null }; } });
check('T10 ingen databasekald ved ugyldigt token', called === 0);
r = await cal(new Request('https://u/x?t=' + tok, { method: 'POST' }), {}, { env, fetch: mk(null) });
check('T11 POST afvises', r.status === 405);
console.log(bad ? 'FEJL: ' + bad : 'ALLE OK'); process.exit(bad ? 1 : 0);
