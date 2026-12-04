-- Skov (Naturstyrelsen): afdelingsoplysninger, kortlag (GeoJSON) og kontrolskemaer. Punkter (skader m.m.) er almindelige KS-punkter.
create table if not exists public.skov_info (
  project_id uuid primary key references public.projects(id) on delete cascade,
  company_id uuid not null,
  skov text, areal_ha numeric, hugstform text,
  anmeldt_at date, ankomst_at date, note text,
  updated_at timestamptz not null default now()
);
create table if not exists public.skov_layers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  kind text not null default 'andet' check (kind in ('pas_paa','spor','hugst','andet')),
  geojson jsonb not null,
  sample boolean not null default false,
  created_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create index if not exists skov_layers_proj on public.skov_layers(project_id);
create table if not exists public.skov_checks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null references public.projects(id) on delete cascade,
  kind text not null default 'egen' check (kind in ('egen','kontrol')),
  skema text not null default 'tynding',
  data jsonb not null default '{}'::jsonb,
  result text not null default 'godkendt' check (result in ('godkendt','bemaerkning','afvigelse')),
  note text,
  created_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create index if not exists skov_checks_proj on public.skov_checks(project_id);
alter table public.skov_info enable row level security;
alter table public.skov_layers enable row level security;
alter table public.skov_checks enable row level security;
create policy si_select on public.skov_info for select to authenticated using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy si_write on public.skov_info for all to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager())) with check (company_id = (select private.my_company_id()) and (select private.is_manager()) and exists (select 1 from public.projects p where p.id = project_id and p.company_id = skov_info.company_id));
create policy sl_select on public.skov_layers for select to authenticated using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy sl_write on public.skov_layers for all to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager())) with check (company_id = (select private.my_company_id()) and (select private.is_manager()) and exists (select 1 from public.projects p where p.id = project_id and p.company_id = skov_layers.company_id));
create policy sc_select on public.skov_checks for select to authenticated using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy sc_insert on public.skov_checks for insert to authenticated with check (company_id = (select private.my_company_id()) and created_by = (select auth.uid()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy sc_manage on public.skov_checks for update to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager())) with check (company_id = (select private.my_company_id()) and (select private.is_manager()));
create policy sc_del on public.skov_checks for delete to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager()));
revoke all on public.skov_info, public.skov_layers, public.skov_checks from anon;
grant select, insert, update, delete on public.skov_info, public.skov_layers, public.skov_checks to authenticated;
