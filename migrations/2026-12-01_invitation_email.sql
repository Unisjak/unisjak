-- Ret e-mailen på en åben invitation (uden at slette og oprette igen)
create or replace function public.update_invitation_email(p_id uuid, p_email text)
returns void language plpgsql security definer set search_path = '' as $$
declare i public.invitations; e text := lower(btrim(coalesce(p_email, '')));
begin
  select * into i from public.invitations
   where id = p_id and company_id = private.my_company_id() and accepted_at is null;
  if not found then raise exception 'Invitationen findes ikke eller er allerede brugt'; end if;
  if not (private.is_admin() or (private.is_manager() and i.role = 'svend')) then raise exception 'Du må ikke rette denne invitation'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Skriv en gyldig e-mailadresse'; end if;
  if exists (select 1 from auth.users u join public.profiles p on p.id = u.id where lower(u.email) = e) then
    raise exception 'E-mailen tilhører allerede en bruger i UniSjak'; end if;
  if exists (select 1 from public.invitations where email = e and accepted_at is null and id <> p_id) then
    raise exception 'E-mailen har allerede en åben invitation'; end if;
  update public.invitations set email = e, expires_at = greatest(expires_at, now() + interval '7 days') where id = p_id;
end $$;
revoke all on function public.update_invitation_email(uuid, text) from public;
grant execute on function public.update_invitation_email(uuid, text) to authenticated;
