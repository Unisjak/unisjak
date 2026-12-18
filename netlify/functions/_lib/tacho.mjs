// Fartskriver: læser førerkortets .DDD-fil (EU-format) – samme kode som i appen, bruges når filer kommer på mail.
export const TACHO_ACT = ['R', 'A', 'W', 'D'];   // 00 pause/hvil, 01 rådighed, 10 andet arbejde, 11 kørsel
export const TACHO_NATION = [null, 'AT', 'AL', 'AD', 'AM', 'AZ', 'BE', 'BG', 'BA', 'BY', 'CH', 'CY', 'CZ', 'DE', 'DK', 'ES', 'EE', 'FR', 'FI', 'LI', 'FO', 'GB', 'GE', 'GR', 'HU', 'HR', 'IT', 'IE', 'IS', 'KZ', 'LU', 'LT', 'LV', 'MT', 'MC', 'MD', 'MK', 'NO', 'NL', 'PT', 'PL', 'RO', 'SM', 'RU', 'SE', 'SK', 'SI', 'TM', 'TR', 'UA', 'VA', 'RS', 'ME', 'RS', 'UZ', 'TJ'];   // NationNumeric (førerkortets landekoder) → ISO
export function tachoParse(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), blocks = new Map();
    let o = 0;
    while (o + 5 <= u8.length) {   // [FID 2][type 1][længde 2][data]
        const fid = dv.getUint16(o), typ = u8[o + 2], len = dv.getUint16(o + 3); o += 5;
        if (o + len > u8.length) break;
        if (typ === 0 || typ === 2) { const k = fid + ':' + typ; if (!blocks.has(k)) blocks.set(k, u8.subarray(o, o + len)); }
        o += len;
    }
    const get = fid => blocks.get(fid + ':0') || blocks.get(fid + ':2');
    const txt = (a, s, n) => { let r = ''; for (let i = s; i < s + n && i < a.length; i++) { const c = a[i]; if (c >= 32 && c !== 255) r += String.fromCharCode(c); } return r.trim(); };
    const id = get(0x0520), act = get(0x0504);
    if (!act || act.length < 8) throw new Error('Filen ligner ikke en download fra et førerkort');
    const out = { card_no: '', name: '', records: [] };
    if (id && id.length >= 137) { out.card_no = txt(id, 1, 14).replace(/\s/g, ''); out.name = [txt(id, 65 + 36 + 1, 35), txt(id, 65 + 1, 35)].filter(Boolean).join(' '); }
    const pl = get(0x0506); out.places = [];   // steder: land ved start og slut på hver arbejdsdag (bruges til udlandsdøgn)
    if (pl && pl.length > 10) { const g2 = (pl.length - 1) % 10 !== 0 && (pl.length - 2) % 21 === 0, hd = g2 ? 2 : 1, sz = g2 ? 21 : 10;
        for (let i = hd; i + sz <= pl.length; i += sz) { const t = ((pl[i] << 24) >>> 0) + (pl[i + 1] << 16) + (pl[i + 2] << 8) + pl[i + 3], cc = TACHO_NATION[pl[i + 5]]; if (t > 946684800 && t < 4102444800 && cc) out.places.push({ t, ty: pl[i + 4], cc }); }
        out.places.sort((a, b) => a.t - b.t); }
    const av = new DataView(act.buffer, act.byteOffset, act.byteLength), oldest = av.getUint16(0), newest = av.getUint16(2), B = act.subarray(4), L = B.length;
    if (!L || newest >= L || oldest >= L) return out;
    const b = i => B[((i % L) + L) % L], u16 = i => (b(i) << 8) | b(i + 1), u32 = i => ((b(i) << 24) >>> 0) + (b(i + 1) << 16) + (b(i + 2) << 8) + b(i + 3);
    let pos = newest, guard = 0;
    while (guard++ < 400) {
        const prev = u16(pos), len = u16(pos + 2), date = u32(pos + 4), km = u16(pos + 10);
        if (len >= 12 && len < 2000 && date > 946684800 && date < 4102444800) {   // 2000–2100
            const ch = []; for (let i = 12; i + 1 < len; i += 2) { const v = u16(pos + i), p = (v >> 13) & 1, c = (v >> 14) & 1, a = (v >> 11) & 3, t = v & 0x7FF; if (t < 1440) ch.push({ t, a: p && !c ? 'R' : TACHO_ACT[a] }); }
            out.records.push({ day: date - (date % 86400), km, ch });
        }
        if (pos === oldest || !prev || prev > L) break;
        pos = ((pos - prev) % L + L) % L;
    }
    out.records.reverse();
    return out;
}
export const tachoLocal = ms => { const p = new Intl.DateTimeFormat('da-DK', { timeZone: 'Europe/Copenhagen', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)), g = k => (p.find(x => x.type === k) || {}).value; return { ds: g('year') + '-' + g('month') + '-' + g('day'), hm: g('hour') + ':' + g('minute') }; };
export function tachoDays(parsed) {   // UTC-registreringer → danske arbejdsdage
    const segs = [];
    parsed.records.forEach(r => { r.ch.forEach((c, i) => { const end = i + 1 < r.ch.length ? r.ch[i + 1].t : 1440; if (end > c.t) segs.push({ s: (r.day + c.t * 60) * 1000, e: (r.day + end * 60) * 1000, a: c.a }); }); });
    segs.sort((x, y) => x.s - y.s);
    const days = new Map(), dayOf = ds => days.get(ds) || (days.set(ds, { work_date: ds, segs: [], km: 0 }), days.get(ds));
    segs.forEach(sg => {   // skær ved dansk midnat
        let s = sg.s; while (s < sg.e) { const l = tachoLocal(s), nx = Math.min(sg.e, s + 60000 * (1440 - (+l.hm.slice(0, 2) * 60 + +l.hm.slice(3)))); dayOf(l.ds).segs.push({ s, e: nx, a: sg.a }); s = nx; }
    });
    parsed.records.forEach(r => { if (r.km) { const d = dayOf(tachoLocal(r.day * 1000 + 12 * 3600000).ds); d.km += r.km; } });
    const res = [];
    days.forEach(d => {
        const act = d.segs.filter(x => x.a !== 'R'); if (!act.length) return;
        const first = act[0].s, last = act[act.length - 1].e, m = { D: 0, W: 0, A: 0, R: 0 }, merged = [];
        d.segs.filter(x => x.e > first && x.s < last).forEach(x => { const s = Math.max(x.s, first), e = Math.min(x.e, last); m[x.a] += (e - s) / 60000; const pv = merged[merged.length - 1]; if (pv && pv.a === x.a && pv.e === s) pv.e = e; else merged.push({ s, e, a: x.a }); });
        if (m.D + m.W + m.A < 5) return;
        const pls = parsed.places || [], inDay = pls.filter(p => tachoLocal(p.t * 1000).ds === d.work_date), before = pls.filter(p => p.t * 1000 <= first).pop(), cs = [...new Set((before ? [before] : []).concat(inDay).map(p => p.cc))];
        res.push({ work_date: d.work_date, first_at: new Date(first).toISOString(), last_at: new Date(last).toISOString(), drive_min: Math.round(m.D), work_min: Math.round(m.W), avail_min: Math.round(m.A), break_min: Math.round(m.R), km: d.km > 0 && d.km < 3000 ? d.km : null, countries: cs.length ? cs.slice(0, 20) : null,
            segments: merged.slice(0, 300).map(x => ({ f: tachoLocal(x.s).hm, t: tachoLocal(x.e).hm, a: x.a })) });
    });
    return res.sort((a, b) => a.work_date.localeCompare(b.work_date));
}
