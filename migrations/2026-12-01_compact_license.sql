-- Komprimering som licens: sa_overview tæller licenser (aktive brugere med modulet) og aflæsninger pr. kunde,
-- og lægger licenserne til MRR når prisen (app_settings.pricing.c_license) er sat og kunden er aktiv.
create or replace function public.sa_overview()
returns jsonb language plpgsql stable security definer set search_path to '' as $function$
declare pr jsonb; first_p numeric; extra_p numeric; lic_p numeric; r jsonb;
begin
  if not private.is_superadmin() then raise exception 'Ingen adgang'; end if;
  select value into pr from public.app_settings where key = 'pricing';
  first_p := coalesce((pr->>'first')::numeric, 249); extra_p := coalesce((pr->>'extra')::numeric, 89);
  lic_p := coalesce(nullif(pr->>'c_license', '')::numeric, 0);
  select jsonb_build_object(
    'cp_price', lic_p,
    'customers', coalesce((select jsonb_agg(c order by (c->>'mrr')::numeric desc) from (
      select jsonb_build_object('id', co.id, 'name', co.name, 'stage', coalesce(a.stage, 'aktiv'), 'users', u.n,
        'ks_7d', (select count(*) from public.photo_entries p where p.company_id = co.id and p.created_at > now() - interval '7 days'),
        'time_7d', (select count(*) from public.time_entries t where t.company_id = co.id and t.created_at > now() - interval '7 days'),
        'cp_lic', l.n,
        'cp_30d', (select count(*) from public.photo_entries p where p.company_id = co.id and p.category = 'Komprimering' and p.created_at > now() - interval '30 days'),
        'mrr', case when coalesce(a.stage, 'aktiv') = 'aktiv' and u.n > 0 then first_p + extra_p * (u.n - 1) + l.n * lic_p else 0 end,
        'trial_ends_at', co.trial_ends_at) c
      from public.companies co
      left join public.crm_accounts a on a.company_id = co.id
      cross join lateral (select count(*) n from public.profiles pf where pf.company_id = co.id and pf.active and pf.role <> 'gaest') u
      cross join lateral (select count(*) n from public.profiles pf where pf.company_id = co.id and pf.active and pf.role <> 'gaest'
          and coalesce(co.modules->>'compact', '') = 'true' and (pf.role = 'admin' or coalesce(pf.features->>'compact', '') = 'true')) l
      order by co.created_at desc limit 200) y), '[]'::jsonb),
    'mail', coalesce((select jsonb_object_agg(s, n) from (select status s, count(*) n from public.mail_messages where direction = 'out' and created_at > now() - interval '30 days' group by status) m), '{}'::jsonb),
    'users_total', (select count(*) from public.profiles where active and company_id is not null),
    'ks_total', (select count(*) from public.photo_entries),
    'time_total', (select count(*) from public.time_entries)
  ) into r;
  return r;
end $function$;
