-- Superadmin: forslag til modtagere, mens man skriver i Til / Cc (kontakter, virksomhedens mail, kundens admin-login)
create or replace function public.sa_mail_suggest(p_q text) returns table(name text, email text, firma text, kilde text)
language plpgsql stable security definer set search_path = '' as $$
declare v text;
begin
  if not private.is_superadmin() then raise exception 'Ingen adgang'; end if;
  p_q := trim(coalesce(p_q, '')); if length(p_q) < 2 then return; end if;
  v := '%' || replace(replace(replace(left(p_q, 80), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  return query
  select distinct on (lower(x.email)) x.name, x.email, x.firma, x.kilde from (
    select k.name::text as name, lower(k.email)::text as email, a.name::text as firma, 'Kontakt'::text as kilde, 1 as pri
      from public.crm_contacts k join public.crm_accounts a on a.id = k.account_id
      where k.email is not null and (k.name ilike v or k.email ilike v or a.name ilike v)
    union all
    select coalesce(nullif(c.info->>'contact', ''), c.name)::text, lower(e.m)::text, c.name::text, 'Virksomhed'::text, 2
      from public.companies c, lateral (values (c.info->>'email'), (c.info->>'billing_email')) e(m)
      where e.m like '%@%' and (c.name ilike v or e.m ilike v or c.info->>'contact' ilike v)
    union all
    select p.full_name::text, lower(u.email)::text, c.name::text, 'Login'::text, 3
      from public.profiles p join auth.users u on u.id = p.id join public.companies c on c.id = p.company_id
      where p.role = 'admin' and p.active and not coalesce(p.is_draft, false) and u.email like '%@%' and u.email not like '%@tlf.unisjak.dk'
        and (p.full_name ilike v or u.email ilike v or c.name ilike v)
  ) x order by lower(x.email), x.pri limit 8;
end $$;
revoke all on function public.sa_mail_suggest(text) from public, anon;
grant execute on function public.sa_mail_suggest(text) to authenticated;
