alter table public.project_participants add column if not exists features jsonb;
create or replace function public.set_participant_features(p_user uuid, p_features jsonb)
returns void language plpgsql security definer set search_path = public, private as $$
declare myc uuid := private.my_company_id();
begin
  if myc is null or not (private.is_admin() or private.is_manager()) then
    raise exception 'Kun admin eller leder kan ændre rettigheder';
  end if;
  update public.project_participants pp set features = p_features
   where pp.user_id = p_user and exists (select 1 from public.project_companies pc
     where pc.project_id = pp.project_id and pc.company_id = pp.company_id
       and pc.owner_company_id = myc and pc.status = 'active');
end $$;
revoke all on function public.set_participant_features(uuid, jsonb) from public;
grant execute on function public.set_participant_features(uuid, jsonb) to authenticated;
