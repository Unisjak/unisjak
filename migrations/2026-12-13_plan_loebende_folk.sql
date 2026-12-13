-- Planlægning: løbende blokke ("indtil videre"), enkeltpersoner på blokke, og med i synkroniseringen til Hvem er hvor
alter table public.plan_cells add column if not exists open_end boolean not null default false;
alter table public.plan_cells add column if not exists series_id uuid;
create index if not exists plan_cells_series on public.plan_cells(series_id) where series_id is not null;

create table if not exists public.plan_cell_people (
  cell_id uuid not null references public.plan_cells(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  primary key (cell_id, user_id)
);
alter table public.plan_cell_people enable row level security;
create policy plan_cell_people_select on public.plan_cell_people for select using (company_id = (select private.my_company_id()) and exists (select 1 from public.plan_cells c where c.id = plan_cell_people.cell_id));
create policy plan_cell_people_write on public.plan_cell_people for all using (company_id = (select private.my_company_id()) and (select private.is_admin())) with check (company_id = (select private.my_company_id()) and (select private.is_admin()));
grant select, insert, update, delete on public.plan_cell_people to authenticated;

create or replace function private.check_cell_person() returns trigger language plpgsql security definer set search_path = '' as $f$
declare c public.plan_cells;
begin
  select * into c from public.plan_cells where id = new.cell_id;
  if not found or c.company_id <> new.company_id or not private.assignable(new.user_id, c.company_id, c.project_id) then raise exception 'Ugyldig person på blokken'; end if;
  return new;
end $f$;
drop trigger if exists trg_cell_person_check on public.plan_cell_people;
create trigger trg_cell_person_check before insert on public.plan_cell_people for each row execute function private.check_cell_person();

-- synkronisering til Hvem er hvor: nu også enkeltpersoner
create or replace function private.plan_sync_cell(p_cell uuid) returns void language plpgsql security definer set search_path = '' as $f$
declare c public.plan_cells; on_ boolean; u uuid; r uuid;
begin
  delete from public.wh_bookings where cell_id = p_cell;
  select * into c from public.plan_cells where id = p_cell; if not found then return; end if;
  select coalesce((modules->>'plan_sync')::boolean, false) into on_ from public.companies where id = c.company_id;
  if not coalesce(on_, false) or c.status = 'stoppet' then return; end if;
  for u in select user_id from public.plan_crew_members where crew_id = c.crew_id union select user_id from public.plan_cell_people where cell_id = p_cell loop
    begin
      if not exists (select 1 from public.wh_bookings b where b.user_id = u and b.d_from <= c.work_date and b.d_to >= c.work_date) then
        insert into public.wh_bookings(company_id, project_id, user_id, d_from, d_to, note, cell_id) values (c.company_id, c.project_id, u, c.work_date, c.work_date, 'Fra planlægning', p_cell);
      end if;
    exception when others then null; end;
  end loop;
  for r in select resource_id from public.plan_cell_resources where cell_id = p_cell loop
    begin
      if not exists (select 1 from public.wh_bookings b where b.resource_id = r and b.d_from <= c.work_date and b.d_to >= c.work_date) then
        insert into public.wh_bookings(company_id, project_id, resource_id, d_from, d_to, note, cell_id) values (c.company_id, c.project_id, r, c.work_date, c.work_date, 'Fra planlægning', p_cell);
      end if;
    exception when others then null; end;
  end loop;
end $f$;
drop trigger if exists trg_plan_cellpeople_sync on public.plan_cell_people;
create trigger trg_plan_cellpeople_sync after insert or delete on public.plan_cell_people for each row execute function private.trg_plan_cellres_sync();

-- løbende blokke: fyld op til 90 dage frem (kaldes hver nat og når en blok gøres løbende)
create or replace function private.plan_extend_open(p_company uuid default null) returns integer language plpgsql security definer set search_path = '' as $f$
declare c public.plan_cells; d date; last_d date; n integer := 0; nid uuid; horizon date := current_date + 90;
begin
  for c in select * from public.plan_cells where open_end and status <> 'stoppet' and work_date < horizon and (p_company is null or company_id = p_company) loop
    last_d := c.work_date; d := c.work_date + 1;
    while d <= horizon loop
      if extract(isodow from d) < 6 then
        insert into public.plan_cells(company_id, project_id, zone_id, work_date, trade_id, crew_id, headcount, note, created_by, series_id)
          values (c.company_id, c.project_id, c.zone_id, d, c.trade_id, c.crew_id, c.headcount, c.note, c.created_by, c.series_id)
          on conflict do nothing returning id into nid;
        if nid is not null then
          insert into public.plan_cell_resources(cell_id, resource_id, company_id) select nid, resource_id, company_id from public.plan_cell_resources where cell_id = c.id;
          insert into public.plan_cell_people(cell_id, user_id, company_id) select nid, user_id, company_id from public.plan_cell_people where cell_id = c.id;
          n := n + 1; nid := null;
        end if;
        last_d := d;
      end if;
      d := d + 1;
    end loop;
    update public.plan_cells set open_end = false where id = c.id;
    update public.plan_cells set open_end = true, series_id = coalesce(series_id, c.series_id) where company_id = c.company_id and zone_id = c.zone_id and trade_id = c.trade_id and work_date = last_d;
  end loop;
  return n;
end $f$;
revoke all on function private.plan_extend_open(uuid) from public, anon, authenticated;

create or replace function public.plan_open_series(p_cell uuid) returns integer language plpgsql security definer set search_path = '' as $f$
declare c public.plan_cells; sid uuid;
begin
  if not private.is_admin() then raise exception 'Kun admin kan ændre planen'; end if;
  select * into c from public.plan_cells where id = p_cell and company_id = private.my_company_id();
  if not found then raise exception 'Ukendt blok'; end if;
  sid := coalesce(c.series_id, gen_random_uuid());
  update public.plan_cells set series_id = sid, open_end = true where id = p_cell;
  return private.plan_extend_open(c.company_id);
end $f$;
create or replace function public.plan_stop_series(p_cell uuid) returns integer language plpgsql security definer set search_path = '' as $f$
declare c public.plan_cells; n integer;
begin
  if not private.is_admin() then raise exception 'Kun admin kan ændre planen'; end if;
  select * into c from public.plan_cells where id = p_cell and company_id = private.my_company_id();
  if not found or c.series_id is null then raise exception 'Blokken er ikke løbende'; end if;
  delete from public.plan_cells where series_id = c.series_id and company_id = c.company_id and work_date > c.work_date; get diagnostics n = row_count;
  update public.plan_cells set open_end = false where series_id = c.series_id and company_id = c.company_id;
  return n;
end $f$;
grant execute on function public.plan_open_series(uuid), public.plan_stop_series(uuid) to authenticated;
revoke execute on function public.plan_open_series(uuid), public.plan_stop_series(uuid) from anon, public;

-- nattens opfyldning for alle virksomheder (kaldes af Netlify-funktionen plan-extend med service-nøgle)
create or replace function public.plan_extend_all() returns integer language sql security definer set search_path = '' as $f$ select private.plan_extend_open(null) $f$;
revoke all on function public.plan_extend_all() from public, anon, authenticated;
grant execute on function public.plan_extend_all() to service_role;

alter publication supabase_realtime add table public.plan_cell_people;
alter table public.plan_cell_people replica identity full;
