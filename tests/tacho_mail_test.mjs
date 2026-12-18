import { ingestTacho } from '../netlify/functions/resend-webhook.mjs';
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : (bad++, console.log('FAIL', n)); };
// syntetisk DDD (samme som tacho_test)
const blk = (fid, data) => { const h = Buffer.alloc(5); h.writeUInt16BE(fid, 0); h[2] = 0; h.writeUInt16BE(data.length, 3); return Buffer.concat([h, data]); };
const id = Buffer.alloc(143, 0x20); id[0] = 0x0D; id.write('DK123456789012', 1, 'latin1');
const v = (a, tm) => (a << 11) | tm, rec = (prev, d, km, ch) => { const b = Buffer.alloc(12 + ch.length * 2); b.writeUInt16BE(prev, 0); b.writeUInt16BE(b.length, 2); b.writeUInt32BE(d, 4); b.writeUInt16BE(km, 10); ch.forEach((c, i) => b.writeUInt16BE(c, 12 + i * 2)); return b; };
const r1 = rec(0, Date.UTC(2026, 11, 15) / 1000, 300, [v(0, 0), v(3, 300), v(0, 600)]), buf = Buffer.alloc(60); r1.copy(buf, 10);
const act = Buffer.alloc(4); act.writeUInt16BE(10, 0); act.writeUInt16BE(10, 2);
const ddd = Buffer.concat([blk(0x0520, id), blk(0x0504, Buffer.concat([act, buf]))]);
const posts = [];
const f = async (u, o) => { u = String(u); if (u.includes('/attachments/')) return new Response(JSON.stringify({ download_url: 'https://dl/x' })); if (u === 'https://dl/x') return new Response(ddd); if (u.includes('/rest/v1/tacho_days')) { posts.push(JSON.parse(o.body)); return new Response('', { status: 201 }); } return new Response('{}'); };
const get = async p => p.startsWith('companies') ? (p.includes('good') ? [{ id: 'c1' }] : []) : [{ card_no: 'DK123456789012', user_id: 'u9' }];
const m = { attachments: [{ id: 'a1', filename: 'C_20261215.ddd', size: ddd.length }, { id: 'a2', filename: 'logo.png', size: 10 }] };
let r = await ingestTacho({ RESEND_API_KEY: 'k' }, { token: 'good', m, d: { email_id: 'e1' }, get, base: 'https://db', S: {}, f });
t('importeret', r.status === 'ok' && r.files === 1 && r.days === 1 && posts[0][0].user_id === 'u9' && posts[0][0].drive_min === 300 && posts[0][0].km === 300);
r = await ingestTacho({ RESEND_API_KEY: 'k' }, { token: 'bad', m, d: { email_id: 'e1' }, get, base: 'https://db', S: {}, f });
t('ukendt adresse', r.status === 'ignored');
console.log(ok + ' ok, ' + bad + ' fejl');
