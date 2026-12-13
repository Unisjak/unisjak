-- Planlægning → Hvem er hvor: ét fælles billede. Slås til pr. virksomhed med modules.plan_sync = true.
-- Planlagte blokke (sjakkets folk + blokkens maskiner) vises automatisk som placeringer i Hvem er hvor.
-- Manuelle placeringer vinder altid: hvis en person/maskine allerede er placeret den dag, springes planlinjen over.
-- Fejl her må aldrig kunne stoppe en ændring i planen (alt er pakket ind i exception-blokke).
alter table public.wh_bookings add column if not exists cell_id uuid references public.plan_cells(id) on delete cascade;
create index if not exists wh_bookings_cell on public.wh_bookings(cell_id) where cell_id is not null;

create or replace function private.plan_sync_cell(p_cell uuid) returns void language plpgsql security definer set search_path = '' as $f$
declare c public.plan_cells; on_ boolean; u uuid; r uuid;
begin
  delete from public.wh_bookings where cell_id = p_cell;
  select * into c from public.plan_cells where id = p_cell; if not found then return; end if;
  select coalesce((modules->>'plan_sync')::boolean, false) into on_ from public.companies where id = c.company_id;
  if not coalesce(on_, false) or c.status = 'stoppet' then return; end if;
  if c.crew_id is not null then
    for u in select user_id from public.plan_crew_members where crew_id = c.crew_id loop
      begin
        if not exists (select 1 from public.wh_bookings b where b.user_id = u and b.d_from <= c.work_date and b.d_to >= c.work_date) then
          insert into public.wh_bookings(company_id, project_id, user_id, d_from, d_to, note, cell_id) values (c.company_id, c.project_id, u, c.work_date, c.work_date, 'Fra planlægning', p_cell);
        end if;
      exception when others then null; end;
    end loop;
  end if;
  for r in select resource_id from public.plan_cell_resources where cell_id = p_cell loop
    begin
      if not exists (select 1 from public.wh_bookings b where b.resource_id = r and b.d_from <= c.work_date and b.d_to >= c.work_date) then
        insert into public.wh_bookings(company_id, project_id, resource_id, d_from, d_to, note, cell_id) values (c.company_id, c.project_id, r, c.work_date, c.work_date, 'Fra planlægning', p_cell);
      end if;
    exception when others then null; end;
  end loop;
end $f$;

create or replace function private.plan_sync_all(p_company uuid) returns integer language plpgsql security definer set search_path = '' as $f$
declare n integer := 0; x uuid;
begin
  for x in select id from public.plan_cells where company_id = p_company and work_date >= current_date loop perform private.plan_sync_cell(x); n := n + 1; end loop;
  return n;
end $f$;

create or replace function private.trg_plan_cell_sync() returns trigger language plpgsql security definer set search_path = '' as $f$
begin
  begin
    if tg_op = 'DELETE' then return old; end if;   -- rækkerne i Hvem er hvor slettes af on delete cascade
    perform private.plan_sync_cell(new.id);
  exception when others then null; end;
  return new;
end $f$;
create or replace function private.trg_plan_cellres_sync() returns trigger language plpgsql security definer set search_path = '' as $f$
begin
  begin perform private.plan_sync_cell(coalesce(new.cell_id, old.cell_id)); exception when others then null; end;
  return coalesce(new, old);
end $f$;
create or replace function private.trg_plan_crewm_sync() returns trigger language plpgsql security definer set search_path = '' as $f$
declare x uuid; cr uuid := coalesce(new.crew_id, old.crew_id);
begin
  begin for x in select id from public.plan_cells where crew_id = cr and work_date >= current_date loop perform private.plan_sync_cell(x); end loop; exception when others then null; end;
  return coalesce(new, old);
end $f$;
-- flyttes eller ændres en planlinje i Hvem er hvor, bliver den en almindelig (manuel) placering
create or replace function private.trg_wh_detach() returns trigger language plpgsql security definer set search_path = '' as $f$
begin
  if new.cell_id is not null and (new.d_from is distinct from old.d_from or new.d_to is distinct from old.d_to or new.project_id is distinct from old.project_id) then new.cell_id := null; end if;
  return new;
end $f$;

drop trigger if exists trg_plan_cell_sync on public.plan_cells;
create trigger trg_plan_cell_sync after insert or update of zone_id, project_id, work_date, crew_id, status on public.plan_cells for each row execute function private.trg_plan_cell_sync();
drop trigger if exists trg_plan_cellres_sync on public.plan_cell_resources;
create trigger trg_plan_cellres_sync after insert or delete on public.plan_cell_resources for each row execute function private.trg_plan_cellres_sync();
drop trigger if exists trg_plan_crewm_sync on public.plan_crew_members;
create trigger trg_plan_crewm_sync after insert or delete on public.plan_crew_members for each row execute function private.trg_plan_crewm_sync();
drop trigger if exists trg_wh_detach on public.wh_bookings;
create trigger trg_wh_detach before update on public.wh_bookings for each row execute function private.trg_wh_detach();

-- Slå til for en virksomhed (Munck er slået til 13/12):
--   update public.companies set modules = modules || '{"plan_sync":true}' where id = '<virksomhed>';
--   select private.plan_sync_all('<virksomhed>');   -- henter allerede planlagte dage med
