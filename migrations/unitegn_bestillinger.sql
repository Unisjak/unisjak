-- UniTegn: bestillingslister (mængder) med afkrydsning til pladsen
create table if not exists public.bestillinger (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  tegning_id uuid references public.tegninger(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  lines jsonb not null default '[]'::jsonb check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) <= 400),
  checked jsonb not null default '{}'::jsonb check (jsonb_typeof(checked) = 'object'),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bestillinger_project_idx on public.bestillinger (project_id, created_at desc);
alter table public.bestillinger enable row level security;
revoke all on public.bestillinger from anon;
grant select, insert, update, delete on public.bestillinger to authenticated;
create policy bestillinger_select on public.bestillinger for select to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy bestillinger_insert on public.bestillinger for insert to authenticated
  with check (company_id = (select private.my_company_id()) and (select private.is_manager())
              and exists (select 1 from public.projects p where p.id = project_id and p.company_id = company_id));
create policy bestillinger_update on public.bestillinger for update to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_manager()))
  with check (company_id = (select private.my_company_id()) and (select private.is_manager()));
create policy bestillinger_delete on public.bestillinger for delete to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_manager()));
-- Medarbejdere på sagen må kun sætte/fjerne flueben (ikke ændre listen)
create or replace function public.bestilling_afkryds(p_id uuid, p_key text, p_val boolean)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bestillinger;
begin
  select * into b from public.bestillinger where id = p_id;
  if not found or b.company_id <> private.my_company_id() or not (private.is_manager() or private.is_project_member(b.project_id)) then raise exception 'ikke tilladt'; end if;
  if char_length(coalesce(p_key, '')) not between 1 and 80 then raise exception 'ugyldig'; end if;
  update public.bestillinger set checked = case when p_val then checked || jsonb_build_object(p_key, true) else checked - p_key end, updated_at = now() where id = p_id;
end $$;
revoke all on function public.bestilling_afkryds(uuid, text, boolean) from public, anon;
grant execute on function public.bestilling_afkryds(uuid, text, boolean) to authenticated;
