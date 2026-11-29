-- Pakke ligger i companies.modules.plan ('standard' = Timer og KS; mangler eller 'komplet' = alt).
-- Ny virksomheds admin vælger pakke ved tilmelding (kun de første 2 dage); derefter ændrer superadmin via sa_update_company.
create or replace function public.choose_company_plan(p_plan text) returns void
language plpgsql security definer set search_path = '' as $$
declare c uuid := private.my_company_id();
begin
  if p_plan not in ('standard','komplet') then raise exception 'Ukendt pakke'; end if;
  if c is null or not private.is_admin() then raise exception 'Kun admin kan vælge pakke'; end if;
  if not exists (select 1 from public.companies where id = c and created_at > now() - interval '2 days') then
    raise exception 'Pakken kan ændres ved at kontakte UniSjak';
  end if;
  update public.companies set modules = coalesce(modules, '{}'::jsonb) || jsonb_build_object('plan', p_plan) where id = c;
end $$;
revoke all on function public.choose_company_plan(text) from public, anon;
grant execute on function public.choose_company_plan(text) to authenticated;
