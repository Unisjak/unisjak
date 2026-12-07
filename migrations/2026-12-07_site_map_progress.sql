-- Fremdrift på tegninger: en række pr. linje (element-nr. i tegningen) der er markeret som lavet. Alle med adgang ser det; kun admin ændrer.
create table if not exists public.site_map_progress (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  map_id uuid not null references public.site_maps(id) on delete cascade,
  item integer not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (map_id, item)
);
create index if not exists site_map_progress_map_idx on public.site_map_progress (map_id);
alter table public.site_map_progress enable row level security;
create policy site_map_progress_select on public.site_map_progress for select to authenticated
  using ((company_id = (select private.my_company_id())) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy site_map_progress_shared_select on public.site_map_progress for select to authenticated
  using (private.shared_member(project_id));
create policy site_map_progress_insert on public.site_map_progress for insert to authenticated
  with check ((company_id = (select private.my_company_id())) and (select private.is_manager())
    and exists (select 1 from public.site_maps m where m.id = map_id and m.project_id = site_map_progress.project_id and m.company_id = site_map_progress.company_id));
create policy site_map_progress_delete on public.site_map_progress for delete to authenticated
  using ((company_id = (select private.my_company_id())) and (select private.is_manager()));
create policy site_map_progress_sa_all on public.site_map_progress for all to authenticated
  using ((select private.is_superadmin())) with check ((select private.is_superadmin()));
grant select, insert, delete on public.site_map_progress to authenticated;
