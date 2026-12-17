-- UniTegn: indmålinger fra landmåler (Trimble CSV/TXT) pr. sag. Selve punkterne ligger komprimeret i storage-mappen unitegn
-- (<firma>/<sag>/maal-<id>.json.gz); rækken her holder styr på filerne. Samme fil kan ikke indlæses to gange på samme sag (hash).
create table if not exists public.maalinger (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  hash text not null check (char_length(hash) between 16 and 128),
  n int not null default 0,
  crs text,
  path text not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (project_id, hash)
);
create index if not exists maalinger_project_idx on public.maalinger (project_id, created_at);
alter table public.maalinger enable row level security;
revoke all on public.maalinger from anon;
grant select, insert, delete on public.maalinger to authenticated;
create policy maalinger_select on public.maalinger for select to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy maalinger_insert on public.maalinger for insert to authenticated
  with check (company_id = (select private.my_company_id()) and (select private.is_manager())
              and exists (select 1 from public.projects p where p.id = project_id and p.company_id = company_id));
create policy maalinger_delete on public.maalinger for delete to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_manager()));

-- Firmaets egne koder: hvilket lag en landmålerkode (fx "br1000bt", "gravekasse", "20ral") hører til. Læres én gang, gælder alle sager.
create table if not exists public.maal_koder (
  company_id uuid not null references public.companies(id) on delete cascade,
  code text not null check (char_length(code) between 1 and 60),
  layer text not null check (char_length(layer) between 1 and 40),
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (company_id, code)
);
alter table public.maal_koder enable row level security;
revoke all on public.maal_koder from anon;
grant select, insert, update, delete on public.maal_koder to authenticated;
create policy maal_koder_select on public.maal_koder for select to authenticated
  using (company_id = (select private.my_company_id()));
create policy maal_koder_insert on public.maal_koder for insert to authenticated
  with check (company_id = (select private.my_company_id()) and (select private.is_manager()));
create policy maal_koder_update on public.maal_koder for update to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_manager()))
  with check (company_id = (select private.my_company_id()) and (select private.is_manager()));
create policy maal_koder_delete on public.maal_koder for delete to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_manager()));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'maalinger') then
    alter publication supabase_realtime add table public.maalinger;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'maal_koder') then
    alter publication supabase_realtime add table public.maal_koder;
  end if;
end $$;
