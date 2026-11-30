// Netlify Function (planlagt hver nat): finder nye håndværkerfirmaer i CVR (hele Danmark) og lægger første mail som UDKAST i Godkend.
// Kører kun, når reglen 'leadnightly' er slået til i crm_rules, og når Virk-adgang (VIRK_CVR_USER/PASS) er sat. Sender aldrig noget.
// Daglig mængde: LEAD_NIGHTLY_PER_DAY (standard 10), fælles dagsloft LEAD_MAX_PER_DAY (standard 25).
import { searchVirk, mapHit, score } from './crm-leadsuggest.mjs';
import { dbx, usedToday, createLeadDraft } from './_lib/leads.mjs';
export default async () => {
  const env = process.env;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return;
  if (!env.VIRK_CVR_USER || !env.VIRK_CVR_PASS) { console.log('leadnightly: Virk-adgang mangler'); return; }
  const { get } = dbx(env);
  const rule = (await get('crm_rules?key=eq.leadnightly&select=enabled'))[0];
  if (!rule || rule.enabled !== true) { console.log('leadnightly: slået fra'); return; }
  const want = Math.min(Number(env.LEAD_NIGHTLY_PER_DAY) || 10, Math.max(0, (Number(env.LEAD_MAX_PER_DAY) || 25) - await usedToday(env)));
  let made = 0, from = 0;
  for (let page = 0; page < 12 && made < want; page++) {
    const sr = await searchVirk(env, 'alle', 'hele', from);
    if (sr.err) { console.error('leadnightly', sr.err); break; }
    const hits = (sr.d.hits && sr.d.hits.hits) || []; if (!hits.length) break; from += hits.length;
    const firms = hits.map(mapHit).filter(Boolean).sort((a, b) => score(b) - score(a));
    for (const f of firms) {
      if (made >= want) break;
      if (score(f) < 2) continue;
      const st = await createLeadDraft(env, { ...f, industry: 'håndværker' }, f.email, 'entreprenor', 'Leadfinder (nat)');
      if (st === 'udkast') made++;
    }
  }
  console.log('leadnightly: ' + made + ' nye udkast');
};
export const config = { schedule: '30 2 * * *' };
