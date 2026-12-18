-- LER: ledningspakker fra Ledningsejerregistret pr. sag. Ledningerne (læst fra consolidated.gml) ligger komprimeret i
-- storage-mappen unitegn (<firma>/<sag>/ler-<id>.json.gz), og den originale pakke (zip med bilag) ved siden af (ler-<id>.zip).
-- Alle på sagen kan se ledningerne; kun ledere kan lægge pakker op og slette dem. Samme pakke kan ikke lægges op to gange (hash).
create table if not exists public.ler_pakker (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  hash text not null check (char_length(hash) between 16 and 128),
  n int not null default 0,
  nr text check (nr is null or char_length(nr) <= 60),
  fra date,
  til date,
  path text not null,
  zip_path text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (project_id, hash)
);
create index if not exists ler_pakker_project_idx on public.ler_pakker (project_id, created_at);
alter table public.ler_pakker enable row level security;
revoke all on public.ler_pakker from anon;
grant select, insert, delete on public.ler_pakker to authenticated;
drop policy if exists ler_pakker_select on public.ler_pakker;
create policy ler_pakker_select on public.ler_pakker for select to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
drop policy if exists ler_pakker_insert on public.ler_pakker;
create policy ler_pakker_insert on public.ler_pakker for insert to authenticated
  with check (company_id = (select private.my_company_id()) and (select private.is_manager())
              and exists (select 1 from public.projects p where p.id = project_id and p.company_id = company_id));
drop policy if exists ler_pakker_delete on public.ler_pakker;
create policy ler_pakker_delete on public.ler_pakker for delete to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_manager()));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ler_pakker') then
    alter publication supabase_realtime add table public.ler_pakker;
  end if;
end $$;
