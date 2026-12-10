-- Hvem er hvor: folk og maskiner på sager på tværs af kunder (kun admin, projektchef, projektleder)
alter table public.plan_resources add column if not exists driver_id uuid references public.profiles(id) on delete set null;

create or replace function private.wh_mgr() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role::text in ('admin','projektchef','projektleder') from public.profiles where id = auth.uid() and active), false)
$$;
revoke all on function private.wh_mgr() from public, anon;
grant execute on function private.wh_mgr() to authenticated;

create table if not exists public.wh_bookings (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  resource_id uuid references public.plan_resources(id) on delete cascade,
  d_from date not null,
  d_to date not null,
  note text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  constraint wh_one_subject check ((user_id is not null)::int + (resource_id is not null)::int = 1),
  constraint wh_dates check (d_to >= d_from and d_to - d_from <= 366)
);
create index if not exists wh_bookings_co_dates on public.wh_bookings (company_id, d_from, d_to);
create index if not exists wh_bookings_proj on public.wh_bookings (project_id);

create or replace function private.wh_check() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.projects where id = new.project_id and company_id = new.company_id) then raise exception 'Sagen hører ikke til virksomheden'; end if;
  if new.user_id is not null and not exists (select 1 from public.profiles where id = new.user_id and company_id = new.company_id) then raise exception 'Personen hører ikke til virksomheden'; end if;
  if new.resource_id is not null and not exists (select 1 from public.plan_resources where id = new.resource_id and company_id = new.company_id) then raise exception 'Maskinen hører ikke til virksomheden'; end if;
  return new;
end $$;
drop trigger if exists trg_wh_check on public.wh_bookings;
create trigger trg_wh_check before insert or update on public.wh_bookings for each row execute function private.wh_check();

alter table public.wh_bookings enable row level security;
drop policy if exists wh_bookings_mgr on public.wh_bookings;
create policy wh_bookings_mgr on public.wh_bookings for all to authenticated
  using (company_id = (select private.my_company_id()) and (select private.wh_mgr()))
  with check (company_id = (select private.my_company_id()) and (select private.wh_mgr()));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'wh_bookings') then
    alter publication supabase_realtime add table public.wh_bookings;
  end if;
end $$;

-- Placér (eller fjern) en person eller maskine på en sag for en periode. Det der lå der før, klippes af – ingen dobbeltbooking.
create or replace function public.wh_place(p_user uuid, p_resource uuid, p_from date, p_to date, p_project uuid, p_note text default null)
returns void language plpgsql security invoker set search_path = '' as $$
declare r record; cid uuid := (select private.my_company_id());
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere kan planlægge'; end if;
  if (p_user is null) = (p_resource is null) then raise exception 'Vælg enten person eller maskine'; end if;
  if p_to < p_from then raise exception 'Slutdato før startdato'; end if;
  for r in select * from public.wh_bookings
           where company_id = cid and d_from <= p_to and d_to >= p_from
             and ((p_user is not null and user_id = p_user) or (p_resource is not null and resource_id = p_resource))
  loop
    if r.d_from < p_from and r.d_to > p_to then
      update public.wh_bookings set d_to = p_from - 1 where id = r.id;
      insert into public.wh_bookings (company_id, project_id, user_id, resource_id, d_from, d_to, note, created_by)
        values (r.company_id, r.project_id, r.user_id, r.resource_id, p_to + 1, r.d_to, r.note, r.created_by);
    elsif r.d_from < p_from then update public.wh_bookings set d_to = p_from - 1 where id = r.id;
    elsif r.d_to > p_to then update public.wh_bookings set d_from = p_to + 1 where id = r.id;
    else delete from public.wh_bookings where id = r.id;
    end if;
  end loop;
  if p_project is not null then
    insert into public.wh_bookings (company_id, project_id, user_id, resource_id, d_from, d_to, note)
      values (cid, p_project, p_user, p_resource, p_from, p_to, nullif(trim(coalesce(p_note, '')), ''));
  end if;
end $$;
revoke all on function public.wh_place(uuid, uuid, date, date, uuid, text) from public, anon;
grant execute on function public.wh_place(uuid, uuid, date, date, uuid, text) to authenticated;

-- Virkelighed: hvem har timer eller KS-punkter på hvilken sag hvilken dag
create or replace function public.wh_actual(p_from date, p_to date)
returns table (user_id uuid, project_id uuid, work_date date, src text)
language plpgsql stable security definer set search_path = '' as $$
declare cid uuid := (select private.my_company_id());
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere'; end if;
  return query
    select distinct t.user_id, t.project_id, t.work_date, 'timer'::text from public.time_entries t
      where t.company_id = cid and t.work_date between p_from and p_to and t.project_id is not null
    union
    select distinct e.user_id, e.project_id, (e.created_at at time zone 'Europe/Copenhagen')::date, 'ks'::text from public.photo_entries e
      where e.company_id = cid and e.project_id is not null and e.user_id is not null
        and (e.created_at at time zone 'Europe/Copenhagen')::date between p_from and p_to;
end $$;
revoke all on function public.wh_actual(date, date) from public, anon;
grant execute on function public.wh_actual(date, date) to authenticated;
