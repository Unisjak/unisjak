-- Dagsrute: en person kan være på flere sager samme dag (fx tømrer/murer med flere kunder).
-- Grundplaceringen (wh_bookings, "indtil videre") røres ikke. Har en person besøg i wh_stops på en dato,
-- er DET dagens plan i den rækkefølge – dagen efter gælder grundplaceringen igen af sig selv.
-- Tidspunkter er frivillige; rækkefølgen er det vigtige.

create table if not exists public.wh_stops (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,   -- sagens ejer (som wh_bookings)
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_date date not null,
  seq smallint not null default 1,
  t_from time,
  t_to time,
  note text check (note is null or char_length(note) <= 200),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  constraint wh_stops_times check (t_from is null or t_to is null or t_to > t_from)
);
create index if not exists wh_stops_user_day on public.wh_stops (user_id, work_date);
create index if not exists wh_stops_co_day on public.wh_stops (company_id, work_date);

alter table public.wh_stops enable row level security;
drop policy if exists wh_stops_mgr on public.wh_stops;
create policy wh_stops_mgr on public.wh_stops for select to authenticated
  using (company_id = (select private.my_company_id()) and (select private.wh_mgr()));
drop policy if exists wh_stops_own_people on public.wh_stops;
create policy wh_stops_own_people on public.wh_stops for select to authenticated
  using ((select private.wh_mgr()) and exists (select 1 from public.profiles p where p.id = wh_stops.user_id and p.company_id = (select private.my_company_id())));
drop policy if exists wh_stops_me on public.wh_stops;
create policy wh_stops_me on public.wh_stops for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.wh_stops from anon;
grant select on public.wh_stops to authenticated;   -- ændringer kun via wh_day_set

-- "Min dag": medarbejderen må se sine egne placeringer (besluttet 14/12)
drop policy if exists wh_bookings_me on public.wh_bookings;
create policy wh_bookings_me on public.wh_bookings for select to authenticated using (user_id = (select auth.uid()));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'wh_stops') then
    alter publication supabase_realtime add table public.wh_stops;
  end if;
end $$;
alter table public.wh_stops replica identity full;

-- Sæt hele dagens rute for én person på én dato. Tom liste = tilbage til grundplaceringen.
-- p_stops: [{ "project_id": "...", "t_from": "07:00", "t_to": "11:00", "note": "..." }, ...] i rækkefølge
create or replace function public.wh_day_set(p_user uuid, p_date date, p_stops jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare cid uuid := (select private.my_company_id()); ucid uuid; pco uuid; s jsonb; i integer := 0; pid uuid; tf time; tt time;
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere kan planlægge'; end if;
  if p_user is null or p_date is null then raise exception 'Mangler person eller dato'; end if;
  if jsonb_typeof(coalesce(p_stops, '[]'::jsonb)) <> 'array' then raise exception 'Ugyldig rute'; end if;
  if jsonb_array_length(coalesce(p_stops, '[]'::jsonb)) > 12 then raise exception 'Højst 12 besøg på én dag'; end if;
  select company_id into ucid from public.profiles where id = p_user;
  if ucid is null then raise exception 'Ukendt person'; end if;

  -- ryd det, man selv må ændre (samme regel som wh_place)
  delete from public.wh_stops where user_id = p_user and work_date = p_date and (company_id = cid or ucid = cid);

  for s in select value from jsonb_array_elements(coalesce(p_stops, '[]'::jsonb)) loop
    i := i + 1;
    pid := nullif(s->>'project_id', '')::uuid;
    if pid is null then raise exception 'Besøg % mangler sag', i; end if;
    select company_id into pco from public.projects where id = pid;
    if pco is null then raise exception 'Sagen findes ikke'; end if;
    if pco = cid then
      if ucid is distinct from cid and not private.wh_ext_ok(p_user, pid) then raise exception 'Personen er ikke på sagen'; end if;
    elsif ucid = cid then
      if not exists (select 1 from public.project_companies where project_id = pid and company_id = cid and status = 'active') then raise exception 'Sagen er ikke delt med jer'; end if;
    else raise exception 'Du kan kun placere egne folk på andres sager';
    end if;
    tf := nullif(s->>'t_from', '')::time; tt := nullif(s->>'t_to', '')::time;
    if tf is not null and tt is not null and tt <= tf then tt := null; end if;
    insert into public.wh_stops (company_id, project_id, user_id, work_date, seq, t_from, t_to, note, created_by)
      values (pco, pid, p_user, p_date, i, tf, tt, nullif(left(trim(coalesce(s->>'note', '')), 200), ''), auth.uid());
    -- egen person på egen sag: sørg for adgang til sagen (som arbejdskortet)
    if pco = cid and ucid = cid then
      begin
        if not exists (select 1 from public.project_members where project_id = pid and user_id = p_user) then
          insert into public.project_members (project_id, user_id, company_id) values (pid, p_user, cid);
        end if;
      exception when others then null; end;
    end if;
  end loop;
  return i;
end $$;
revoke all on function public.wh_day_set(uuid, date, jsonb) from public, anon;
grant execute on function public.wh_day_set(uuid, date, jsonb) to authenticated;
