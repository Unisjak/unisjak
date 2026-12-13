// Netlify Scheduled Function: time-remind – påmindelse om at taste timer (push).
// Kører hver time på hverdage (UTC 13–16) og sender kun, når klokken i Danmark er virksomhedens påmindelsestime (standard 16).
// Sender kun til folk, der har registreret timer de seneste 14 dage, men ingen i dag, og som har slået notifikationer til.
// Virksomhedens indstilling: companies.time_remind (til/fra) og companies.time_remind_hour (0–23).
// Miljø: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (+ VAPID_SUBJECT)
import { sendPush } from './_lib/webpush.mjs';

export function dkNow(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Copenhagen', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(now).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), dow: p.weekday };
}
const ago = (date, n) => { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };

export async function run(env, f = fetch, send = sendPush, now = new Date()) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return { skipped: 'not configured' };
  const t = dkNow(now); if (t.dow === 'Sat' || t.dow === 'Sun') return { skipped: 'weekend' };
  const base = env.SUPABASE_URL.replace(/\/+$/, ''), H = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY };
  const get = async q => { const r = await f(base + '/rest/v1/' + q, { headers: H }); if (!r.ok) throw new Error(q.split('?')[0] + ' ' + r.status); return r.json(); };
  const cos = (await get(`companies?time_remind=eq.true&time_remind_hour=eq.${t.hour}&select=id`)).map(c => c.id);
  if (!cos.length) return { sent: 0, companies: 0 };
  const idList = cos.join(',');
  const recent = await get(`time_entries?company_id=in.(${idList})&work_date=gte.${ago(t.date, 14)}&select=user_id,work_date&limit=50000`);
  const today = new Set(recent.filter(e => e.work_date === t.date).map(e => e.user_id));
  const cand = [...new Set(recent.map(e => e.user_id))].filter(u => !today.has(u));
  if (!cand.length) return { sent: 0, companies: cos.length };
  const act = new Set((await get(`profiles?id=in.(${cand.join(',')})&active=eq.true&select=id`)).map(p => p.id));
  const ids = cand.filter(u => act.has(u)); if (!ids.length) return { sent: 0, companies: cos.length };
  const subs = await get(`push_subscriptions?user_id=in.(${ids.join(',')})&select=id,user_id,endpoint,p256dh,auth`);
  const fri = t.dow === 'Fri', payload = { title: fri ? 'Husk timerne for ugen' : 'Husk dine timer', body: fri ? 'Tast dagens timer og tjek, at hele ugen er udfyldt.' : 'Tast dagens timer, så er det klaret.', url: '/', tag: 'time-remind' };
  let sent = 0; const dead = [];
  await Promise.all(subs.map(async s => { const r = await send(s, payload, env, f); if (r.ok) sent++; else if (r.gone) dead.push(s.id); else console.error('time-remind push', r.status, r.error || ''); }));
  if (dead.length) await f(`${base}/rest/v1/push_subscriptions?id=in.(${dead.join(',')})`, { method: 'DELETE', headers: H });
  return { sent, people: ids.length, devices: subs.length, companies: cos.length };
}
export default async () => {
  try { const r = await run(process.env); console.log('time-remind', JSON.stringify(r)); }
  catch (e) { console.error('time-remind', e && e.message); }
};
export const config = { schedule: '0 13-16 * * 1-5' };
