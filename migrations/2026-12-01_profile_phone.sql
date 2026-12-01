-- Telefonnummer på profilen + kontaktliste (anvendt via migration profile_phone_contacts)
alter table public.profiles add column if not exists phone text;
alter table public.profiles drop constraint if exists profiles_phone_chk;
alter table public.profiles add constraint profiles_phone_chk check (phone is null or (length(phone) between 3 and 30 and phone ~ '^[0-9+() .-]+$'));
create or replace function public.team_contacts()
returns table(id uuid, full_name text, role text, phone text)
language plpgsql stable security definer set search_path = '' as $$
declare me public.profiles;
begin
  select * into me from public.profiles where profiles.id = auth.uid() and active;
  if not found or me.company_id is null then return; end if;
  return query
    select p.id, p.full_name, p.role::text, p.phone from public.profiles p
     where p.company_id = me.company_id and p.active and not coalesce(p.is_draft, false) and p.role <> 'gaest'
       and (me.role <> 'gaest' or p.role = 'admin')
     order by (p.role = 'admin') desc, p.full_name;
end $$;
revoke all on function public.team_contacts() from public;
grant execute on function public.team_contacts() to authenticated;

-- Stilling (anvendt via migration profile_title_contacts)
alter table public.profiles add column if not exists title text;
alter table public.profiles drop constraint if exists profiles_title_chk;
alter table public.profiles add constraint profiles_title_chk check (title is null or length(title) between 1 and 60);
drop function if exists public.team_contacts();
create or replace function public.team_contacts()
returns table(id uuid, full_name text, role text, phone text, title text)
language plpgsql stable security definer set search_path = '' as $$
declare me public.profiles;
begin
  select * into me from public.profiles where profiles.id = auth.uid() and active;
  if not found or me.company_id is null then return; end if;
  return query
    select p.id, p.full_name, p.role::text, p.phone, p.title from public.profiles p
     where p.company_id = me.company_id and p.active and not coalesce(p.is_draft, false) and p.role <> 'gaest'
       and (me.role <> 'gaest' or p.role = 'admin')
     order by (p.role = 'admin') desc, p.full_name;
end $$;
revoke all on function public.team_contacts() from public;
grant execute on function public.team_contacts() to authenticated;
