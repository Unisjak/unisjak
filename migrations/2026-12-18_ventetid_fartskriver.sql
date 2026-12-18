-- Ventetid på ture (vognmand fakturerer ventetid) + fartskriver: dage læst fra førerkortets .DDD-fil

alter table public.wh_stops add column if not exists wait_min integer not null default 0 check (wait_min between 0 and 1440);
alter table public.wh_stops add column if not exists wait_from timestamptz;

-- start/stop ventetid (chaufføren eller en leder)
create or replace function public.wh_stop_wait(p_id uuid, p_on boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare st public.wh_stops;
begin
  select * into st from public.wh_stops where id = p_id;
  if not found then raise exception 'Turen findes ikke'; end if;
  if not private.wh_can_load(st) then raise exception 'Du kan ikke registrere ventetid på denne tur'; end if;
  if p_on then
    update public.wh_stops set wait_from = coalesce(wait_from, now()) where id = p_id returning * into st;
  elsif st.wait_from is not null then
    update public.wh_stops set wait_min = least(1440, wait_min + greatest(0, round(extract(epoch from (now() - wait_from)) / 60))::int), wait_from = null where id = p_id returning * into st;
  end if;
  return jsonb_build_object('wait_min', st.wait_min, 'wait_from', st.wait_from);
end $$;
revoke all on function public.wh_stop_wait(uuid, boolean) from public, anon;
grant execute on function public.wh_stop_wait(uuid, boolean) to authenticated;

-- Min dag skal også have ventetid med
drop function if exists public.wh_my_day(date, date);
create or replace function public.wh_my_day(p_from date, p_to date)
returns table (id uuid, project_id uuid, user_id uuid, resource_id uuid, res_name text, work_date date, seq smallint, t_from time, t_to time, note text,
  load_from text, material text, loads_plan smallint, loads_done smallint, unit text, tons numeric, wait_min integer, wait_from timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, s.project_id, s.user_id, s.resource_id, r.name, s.work_date, s.seq, s.t_from, s.t_to, s.note, s.load_from, s.material, s.loads_plan, s.loads_done, s.unit, s.tons, s.wait_min, s.wait_from
  from public.wh_stops s left join public.plan_resources r on r.id = s.resource_id
  where s.work_date between p_from and least(p_to, p_from + 14)
    and (s.user_id = auth.uid() or r.driver_id = auth.uid())
  order by s.work_date, s.seq
$$;
revoke all on function public.wh_my_day(date, date) from public, anon;
grant execute on function public.wh_my_day(date, date) to authenticated;

-- førerkort → medarbejder (huskes, så næste fil kobles af sig selv)
create table if not exists public.tacho_cards (
  company_id uuid not null references public.companies(id) on delete cascade,
  card_no text not null check (char_length(card_no) between 4 and 20),
  user_id uuid not null references public.profiles(id) on delete cascade,
  driver_name text check (driver_name is null or char_length(driver_name) <= 80),
  created_at timestamptz not null default now(),
  primary key (company_id, card_no)
);
alter table public.tacho_cards enable row level security;
drop policy if exists tacho_cards_mgr on public.tacho_cards;
create policy tacho_cards_mgr on public.tacho_cards for all to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or (select private.wh_mgr())))
  with check (company_id = (select private.my_company_id()) and ((select private.is_manager()) or (select private.wh_mgr()))
    and exists (select 1 from public.profiles p where p.id = tacho_cards.user_id and p.company_id = (select private.my_company_id())));
revoke all on public.tacho_cards from anon;

-- én række pr. fører og dag (lokal dansk dato), læst fra førerkortet
create table if not exists public.tacho_days (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  card_no text not null check (char_length(card_no) between 4 and 20),
  user_id uuid references public.profiles(id) on delete set null,
  work_date date not null,
  first_at timestamptz,
  last_at timestamptz,
  drive_min integer not null default 0 check (drive_min between 0 and 1440),
  work_min integer not null default 0 check (work_min between 0 and 1440),
  avail_min integer not null default 0 check (avail_min between 0 and 1440),
  break_min integer not null default 0 check (break_min between 0 and 1440),
  km integer check (km is null or km between 0 and 3000),
  segments jsonb not null default '[]'::jsonb check (jsonb_typeof(segments) = 'array' and pg_column_size(segments) < 20000),
  applied_at timestamptz,
  imported_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (company_id, card_no, work_date)
);
create index if not exists tacho_days_user on public.tacho_days (user_id, work_date);
alter table public.tacho_days enable row level security;
drop policy if exists tacho_days_mgr on public.tacho_days;
create policy tacho_days_mgr on public.tacho_days for all to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or (select private.wh_mgr())))
  with check (company_id = (select private.my_company_id()) and ((select private.is_manager()) or (select private.wh_mgr())));
drop policy if exists tacho_days_me on public.tacho_days;
create policy tacho_days_me on public.tacho_days for select to authenticated
  using (company_id = (select private.my_company_id()) and user_id = (select auth.uid()));
revoke all on public.tacho_days from anon;
grant select, insert, update, delete on public.tacho_days to authenticated;
grant select, insert, update, delete on public.tacho_cards to authenticated;

-- ventetid bevares, når ruten gemmes om
create or replace function private.wh_stop_ins(p_user uuid, p_res uuid, p_date date, i integer, s jsonb, pco uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare tf time := nullif(s->>'t_from', '')::time; tt time := nullif(s->>'t_to', '')::time; u text := nullif(s->>'unit', '');
begin
  if tf is not null and tt is not null and tt <= tf then tt := null; end if;
  if u is not null and u not in ('time', 'laes', 'ton') then u := null; end if;
  insert into public.wh_stops (company_id, project_id, user_id, resource_id, work_date, seq, t_from, t_to, note, load_from, material, loads_plan, loads_done, unit, tons, wait_min, created_by)
  values (pco, (s->>'project_id')::uuid, p_user, p_res, p_date, i, tf, tt,
    nullif(left(trim(coalesce(s->>'note', '')), 200), ''), nullif(left(trim(coalesce(s->>'load_from', '')), 120), ''), nullif(left(trim(coalesce(s->>'material', '')), 60), ''),
    least(999, greatest(0, nullif(s->>'loads_plan', '')::int)), least(999, greatest(0, coalesce(nullif(s->>'loads_done', '')::int, 0))), u,
    greatest(0, nullif(replace(s->>'tons', ',', '.'), '')::numeric), least(1440, greatest(0, coalesce(nullif(s->>'wait_min', '')::int, 0))), auth.uid());
end $$;
revoke all on function private.wh_stop_ins(uuid, uuid, date, integer, jsonb, uuid) from public, anon;
