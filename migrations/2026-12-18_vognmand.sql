-- Vognmand: lastbiler (og maskiner) kan have dagsrute med ture – læssested, materiale, antal læs og afregning.
-- Føreren følger lastbilens rute (vises i frontend). Chaufføren tæller læs i Min dag.

alter table public.wh_stops alter column user_id drop not null;
alter table public.wh_stops add column if not exists resource_id uuid references public.plan_resources(id) on delete cascade;
alter table public.wh_stops add column if not exists load_from text check (load_from is null or char_length(load_from) <= 120);
alter table public.wh_stops add column if not exists material text check (material is null or char_length(material) <= 60);
alter table public.wh_stops add column if not exists loads_plan smallint check (loads_plan is null or loads_plan between 0 and 999);
alter table public.wh_stops add column if not exists loads_done smallint not null default 0 check (loads_done between 0 and 999);
alter table public.wh_stops add column if not exists unit text check (unit is null or unit in ('time', 'laes', 'ton'));
alter table public.wh_stops add column if not exists tons numeric(9, 2) check (tons is null or tons >= 0);
alter table public.wh_stops drop constraint if exists wh_stops_who;
alter table public.wh_stops add constraint wh_stops_who check ((user_id is null) <> (resource_id is null));
create index if not exists wh_stops_res_day on public.wh_stops (resource_id, work_date);

-- ledere ser egne lastbilers ture (også på andres sager); føreren ser sin lastbils ture
drop policy if exists wh_stops_own_res on public.wh_stops;
create policy wh_stops_own_res on public.wh_stops for select to authenticated
  using ((select private.wh_mgr()) and exists (select 1 from public.plan_resources r where r.id = wh_stops.resource_id and r.company_id = (select private.my_company_id())));
drop policy if exists wh_stops_driver on public.wh_stops;
create policy wh_stops_driver on public.wh_stops for select to authenticated
  using (exists (select 1 from public.plan_resources r where r.id = wh_stops.resource_id and r.driver_id = (select auth.uid())));

-- fælles indsætning af ét besøg/én tur
create or replace function private.wh_stop_ins(p_user uuid, p_res uuid, p_date date, i integer, s jsonb, pco uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare tf time := nullif(s->>'t_from', '')::time; tt time := nullif(s->>'t_to', '')::time; u text := nullif(s->>'unit', '');
begin
  if tf is not null and tt is not null and tt <= tf then tt := null; end if;
  if u is not null and u not in ('time', 'laes', 'ton') then u := null; end if;
  insert into public.wh_stops (company_id, project_id, user_id, resource_id, work_date, seq, t_from, t_to, note, load_from, material, loads_plan, loads_done, unit, tons, created_by)
  values (pco, (s->>'project_id')::uuid, p_user, p_res, p_date, i, tf, tt,
    nullif(left(trim(coalesce(s->>'note', '')), 200), ''), nullif(left(trim(coalesce(s->>'load_from', '')), 120), ''), nullif(left(trim(coalesce(s->>'material', '')), 60), ''),
    least(999, greatest(0, nullif(s->>'loads_plan', '')::int)), least(999, greatest(0, coalesce(nullif(s->>'loads_done', '')::int, 0))), u,
    greatest(0, nullif(replace(s->>'tons', ',', '.'), '')::numeric), auth.uid());
end $$;
revoke all on function private.wh_stop_ins(uuid, uuid, date, integer, jsonb, uuid) from public, anon;

-- personens dag (nu med turfelter og bevarede læs)
create or replace function public.wh_day_set(p_user uuid, p_date date, p_stops jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare cid uuid := (select private.my_company_id()); ucid uuid; pco uuid; s jsonb; i integer := 0; pid uuid;
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere kan planlægge'; end if;
  if p_user is null or p_date is null then raise exception 'Mangler person eller dato'; end if;
  if jsonb_typeof(coalesce(p_stops, '[]'::jsonb)) <> 'array' then raise exception 'Ugyldig rute'; end if;
  if jsonb_array_length(coalesce(p_stops, '[]'::jsonb)) > 12 then raise exception 'Højst 12 besøg på én dag'; end if;
  select company_id into ucid from public.profiles where id = p_user;
  if ucid is null then raise exception 'Ukendt person'; end if;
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
    perform private.wh_stop_ins(p_user, null, p_date, i, s, pco);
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

-- lastbilens/maskinens dag (kun egne)
create or replace function public.wh_day_set_r(p_res uuid, p_date date, p_stops jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare cid uuid := (select private.my_company_id()); pco uuid; s jsonb; i integer := 0; pid uuid; drv uuid;
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere kan planlægge'; end if;
  if p_res is null or p_date is null then raise exception 'Mangler lastbil eller dato'; end if;
  select driver_id into drv from public.plan_resources where id = p_res and company_id = cid;
  if not found then raise exception 'Lastbilen hører ikke til virksomheden'; end if;
  if jsonb_typeof(coalesce(p_stops, '[]'::jsonb)) <> 'array' then raise exception 'Ugyldig rute'; end if;
  if jsonb_array_length(coalesce(p_stops, '[]'::jsonb)) > 12 then raise exception 'Højst 12 ture på én dag'; end if;
  delete from public.wh_stops where resource_id = p_res and work_date = p_date;
  for s in select value from jsonb_array_elements(coalesce(p_stops, '[]'::jsonb)) loop
    i := i + 1;
    pid := nullif(s->>'project_id', '')::uuid;
    if pid is null then raise exception 'Tur % mangler sag', i; end if;
    select company_id into pco from public.projects where id = pid;
    if pco is null then raise exception 'Sagen findes ikke'; end if;
    if pco <> cid and not exists (select 1 from public.project_companies where project_id = pid and company_id = cid and status = 'active') then raise exception 'Sagen er ikke delt med jer'; end if;
    perform private.wh_stop_ins(null, p_res, p_date, i, s, pco);
    if drv is not null and pco = cid then
      begin
        if not exists (select 1 from public.project_members where project_id = pid and user_id = drv) then
          insert into public.project_members (project_id, user_id, company_id) values (pid, drv, cid);
        end if;
      exception when others then null; end;
    end if;
  end loop;
  return i;
end $$;
revoke all on function public.wh_day_set_r(uuid, date, jsonb) from public, anon;
grant execute on function public.wh_day_set_r(uuid, date, jsonb) to authenticated;

-- chaufføren (eller en leder) tæller læs
create or replace function public.wh_stop_load(p_id uuid, p_delta integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare st public.wh_stops; n integer;
begin
  select * into st from public.wh_stops where id = p_id;
  if not found then raise exception 'Turen findes ikke'; end if;
  if not coalesce(st.user_id = auth.uid()
      or exists (select 1 from public.plan_resources r where r.id = st.resource_id and r.driver_id = auth.uid())
      or ((select private.wh_mgr()) and (st.company_id = (select private.my_company_id())
          or exists (select 1 from public.plan_resources r where r.id = st.resource_id and r.company_id = (select private.my_company_id())))), false) then
    raise exception 'Du kan ikke tælle læs på denne tur';
  end if;
  update public.wh_stops set loads_done = least(999, greatest(0, loads_done + greatest(-5, least(5, coalesce(p_delta, 1)))))
    where id = p_id returning loads_done into n;
  return n;
end $$;
revoke all on function public.wh_stop_load(uuid, integer) from public, anon;
grant execute on function public.wh_stop_load(uuid, integer) to authenticated;

-- Min dag: egne besøg + ture på den lastbil, man er fast fører på (med lastbilens navn)
create or replace function public.wh_my_day(p_from date, p_to date)
returns table (id uuid, project_id uuid, user_id uuid, resource_id uuid, res_name text, work_date date, seq smallint, t_from time, t_to time, note text,
  load_from text, material text, loads_plan smallint, loads_done smallint, unit text, tons numeric)
language sql stable security definer set search_path = '' as $$
  select s.id, s.project_id, s.user_id, s.resource_id, r.name, s.work_date, s.seq, s.t_from, s.t_to, s.note, s.load_from, s.material, s.loads_plan, s.loads_done, s.unit, s.tons
  from public.wh_stops s left join public.plan_resources r on r.id = s.resource_id
  where s.work_date between p_from and least(p_to, p_from + 14)
    and (s.user_id = auth.uid() or r.driver_id = auth.uid())
  order by s.work_date, s.seq
$$;
revoke all on function public.wh_my_day(date, date) from public, anon;
grant execute on function public.wh_my_day(date, date) to authenticated;
