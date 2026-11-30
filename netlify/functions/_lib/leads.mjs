// Fælles for leadfinder: opret lead + kontakt + første mail som UDKAST. Sender aldrig noget.
import { serviceRpc, fillTpl } from './crm-auth.mjs';
import { draftFirst } from './ai-draft.mjs';

export const EMAIL = /^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;]+$/;
export const FIRST_TPL = { subject: 'Timer og KS til {virksomhed}', body: 'Hej {navn},\n\nJeg er rørlægger og har selv bygget UniSjak: en enkel app til timer, KS og opgaver på pladsen – så man slipper for papirer og sene aftenopgør.\n\nVil I prøve den gratis i en måned med {virksomhed}? Svar blot på denne mail, så sætter jeg jer op.\n\nMorten, UniSjak\nunisjak.dk\n\nSvar STOP, hvis du ikke vil høre fra mig igen.' };
export function dbx(env) {
  const base = env.SUPABASE_URL.replace(/\/+$/, ''), S = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  return { base, S, get: async p => { const r = await fetch(base + '/rest/v1/' + p, { headers: S }); return r.ok ? r.json() : []; } };
}
export async function usedToday(env) {
  const { base, S } = dbx(env), since = new Date(Date.now() - 86400_000).toISOString();
  const c = await fetch(`${base}/rest/v1/agent_queue?agent=eq.leadfinder&created_at=gte.${since}&select=id`, { headers: { ...S, Prefer: 'count=exact', Range: '0-0' } });
  return Number((c.headers.get('content-range') || '').split('/')[1]) || 0;
}
// firm: {cvr,name,industry,city,employees}. Returnerer statusstreng ('udkast' = lykkedes).
export async function createLeadDraft(env, firm, email, segment, how0 = 'Leadfinder', extra = {}) {
  const { base, S, get } = dbx(env), rpc = serviceRpc(env);
  email = String(email || '').toLowerCase();
  if (!EMAIL.test(email)) return 'ingen mail';
  if ((await get(`mail_suppressions?email=eq.${encodeURIComponent(email)}&select=email`)).length) return 'afmeldt';
  if ((await get(`crm_accounts?cvr=eq.${firm.cvr}&select=id`)).length || (extra.place_id && (await get(`crm_accounts?place_id=eq.${encodeURIComponent(extra.place_id)}&select=id`)).length) || (await get(`crm_contacts?email=eq.${encodeURIComponent(email)}&select=id`)).length) return 'findes allerede';
  const ar = await fetch(base + '/rest/v1/crm_accounts', { method: 'POST', headers: { ...S, Prefer: 'return=representation' }, body: JSON.stringify({ name: firm.name.slice(0, 160), stage: 'lead', segment, cvr: firm.cvr, source: how0, ...extra, next_followup: new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10) }) });
  const acc = ar.ok ? (await ar.json())[0] : null; if (!acc) return 'fejl';
  await fetch(base + '/rest/v1/crm_contacts', { method: 'POST', headers: S, body: JSON.stringify({ account_id: acc.id, name: '', email }) });
  await fetch(base + '/rest/v1/crm_events', { method: 'POST', headers: S, body: JSON.stringify({ account_id: acc.id, kind: 'system', text: `Fundet af ${how0.toLowerCase()} (CVR ${firm.cvr}${firm.industry ? ', ' + firm.industry : ''}${firm.city ? ', ' + firm.city : ''})` }) });
  let body = null, how = 'skabelon';
  if (env.ANTHROPIC_API_KEY) { try { body = await draftFirst(env, firm); if (body) how = 'AI'; } catch (e) { console.error('leadfinder AI', e && e.message); } }
  if (!body) body = fillTpl(FIRST_TPL.body, '', firm.name);
  const id = await rpc('agent_queue_add', { p_agent: 'leadfinder', p_account: acc.id, p_thread: null, p_to: email, p_subject: fillTpl(FIRST_TPL.subject, '', firm.name), p_body: body, p_reason: `Første mail (${how}) · CVR ${firm.cvr}`, p_dedupe: 'first:' + firm.cvr });
  return id.ok ? 'udkast' : 'fejl';
}

// Reklamebeskyttet firma: gem som telefon-lead. Ingen mail, ingen kø.
export async function createPhoneLead(env, firm, segment, how0, extra = {}) {
  const { base, S, get } = dbx(env);
  if ((await get(`crm_accounts?cvr=eq.${firm.cvr}&select=id`)).length) return 'findes allerede';
  const ar = await fetch(base + '/rest/v1/crm_accounts', { method: 'POST', headers: { ...S, Prefer: 'return=representation' }, body: JSON.stringify({ name: firm.name.slice(0, 160), stage: 'lead', segment, cvr: firm.cvr, source: how0, ...extra, lead_channel: 'phone_only', ad_protected: true }) });
  const acc = ar.ok ? (await ar.json())[0] : null; if (!acc) return 'fejl';
  await fetch(base + '/rest/v1/crm_events', { method: 'POST', headers: S, body: JSON.stringify({ account_id: acc.id, kind: 'system', text: `Reklamebeskyttet i CVR (${firm.cvr}) – kun telefon, ingen mail. ${extra.phone || firm.phone || ''}`.trim() }) });
  return 'telefon';
}
