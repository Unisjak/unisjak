-- UniTegn: egne tegninger pr. sag (vektorelementer + evt. underlæg fra DWG/DXF/DGN)
create table if not exists public.tegninger (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  doc jsonb not null default '{}'::jsonb check (jsonb_typeof(doc) = 'object'),
  under jsonb check (under is null or jsonb_typeof(under) = 'object'),
  crs text,
  version int not null default 1,
  created_by uuid default auth.uid(),
  updated_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tegninger_project_idx on public.tegninger (project_id, updated_at desc);
alter table public.tegninger enable row level security;
revoke all on public.tegninger from anon;
grant select, insert, update, delete on public.tegninger to authenticated;
create policy tegninger_select on public.tegninger for select to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy tegninger_insert on public.tegninger for insert to authenticated
  with check (company_id = (select private.my_company_id()) and (select private.is_manager())
              and exists (select 1 from public.projects p where p.id = project_id and p.company_id = company_id));
create policy tegninger_update on public.tegninger for update to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_manager()))
  with check (company_id = (select private.my_company_id()) and (select private.is_manager())
              and exists (select 1 from public.projects p where p.id = project_id and p.company_id = company_id));
create policy tegninger_delete on public.tegninger for delete to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_manager()));
