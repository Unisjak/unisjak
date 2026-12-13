-- Delte maskiner (fra andre virksomheder) kan lægges på en planlægningsblok.
alter table public.plan_cell_resources drop constraint if exists plan_cell_resources_resource_id_company_id_fkey;
alter table public.plan_cell_resources add constraint plan_cell_resources_resource_id_fkey
  foreign key (resource_id) references public.plan_resources(id) on delete cascade;

create or replace function private.check_cell_resource() returns trigger
language plpgsql security definer set search_path = '' as $$
declare rc uuid;
begin
  select company_id into rc from public.plan_resources where id = new.resource_id;
  if rc is null then raise exception 'Maskinen findes ikke'; end if;
  if rc <> new.company_id and not private.res_visible_to(new.resource_id, new.company_id) then
    raise exception 'Maskinen er ikke delt med jer';
  end if;
  return new;
end $$;
drop trigger if exists trg_check_cell_resource on public.plan_cell_resources;
create trigger trg_check_cell_resource before insert or update on public.plan_cell_resources
  for each row execute function private.check_cell_resource();
