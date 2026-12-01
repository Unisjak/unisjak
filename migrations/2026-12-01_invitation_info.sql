-- Invitationslink (?inv=<id>): lader en ny medarbejder se hvilken virksomhed der har inviteret, uden at kunne se andre invitationer.
create or replace function public.invitation_info(p_id uuid)
returns table(company_name text, email text, full_name text)
language sql stable security definer set search_path = ''
as $$
  select c.name, i.email, i.full_name
    from public.invitations i join public.companies c on c.id = i.company_id
   where i.id = p_id and i.accepted_at is null and i.expires_at > now()
   limit 1
$$;
revoke all on function public.invitation_info(uuid) from public;
grant execute on function public.invitation_info(uuid) to anon, authenticated;
