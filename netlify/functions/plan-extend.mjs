// Netlify Scheduled Function: plan-extend – hver nat. Fylder løbende blokke ("indtil videre") op til 90 dage frem.
// Miljø: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
export async function run(env, f = fetch) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return { skipped: 'not configured' };
  const r = await f(env.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/plan_extend_all', { method: 'POST', headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' }, body: '{}' });
  if (!r.ok) throw new Error('plan_extend_all ' + r.status);
  return { added: await r.json() };
}
export default async () => {
  try { console.log('plan-extend', JSON.stringify(await run(process.env))); }
  catch (e) { console.error('plan-extend', e && e.message); }
};
export const config = { schedule: '15 1 * * *' };
