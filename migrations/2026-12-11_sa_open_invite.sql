create or replace function public.sa_open_invite(p_company uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if not private.is_superadmin() then raise exception 'Ingen adgang'; end if;
  select id into v from public.invitations where company_id = p_company and accepted_at is null and (expires_at is null or expires_at > now()) order by created_at desc limit 1;
  return v;
end $$;
revoke all on function public.sa_open_invite(uuid) from public, anon;
grant execute on function public.sa_open_invite(uuid) to authenticated;
