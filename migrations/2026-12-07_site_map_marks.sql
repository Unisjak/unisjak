-- Markeringer (pil, cirkel, tekst) på tegninger i kortet. Alle med adgang til sagen ser dem; admin opretter/sletter.
create table if not exists public.site_map_marks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  map_id uuid not null references public.site_maps(id) on delete cascade,
  kind text not null check (kind in ('arrow','circle','text')),
  data jsonb not null,
  color text not null default '#E11D48',
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists site_map_marks_map_idx on public.site_map_marks (map_id);
alter table public.site_map_marks enable row level security;
create policy site_map_marks_select on public.site_map_marks for select to authenticated
  using ((company_id = (select private.my_company_id())) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy site_map_marks_shared_select on public.site_map_marks for select to authenticated
  using (private.shared_member(project_id));
create policy site_map_marks_insert on public.site_map_marks for insert to authenticated
  with check ((company_id = (select private.my_company_id())) and (select private.is_manager())
    and exists (select 1 from public.site_maps m where m.id = map_id and m.project_id = site_map_marks.project_id and m.company_id = site_map_marks.company_id));
create policy site_map_marks_delete on public.site_map_marks for delete to authenticated
  using ((company_id = (select private.my_company_id())) and (select private.is_manager()));
create policy site_map_marks_sa_all on public.site_map_marks for all to authenticated
  using ((select private.is_superadmin())) with check ((select private.is_superadmin()));
grant select, insert, delete on public.site_map_marks to authenticated;
