-- Bygherre-kontrolcenter: projekt -> entrepriser (sager), tilsynsrunder, overblik.
alter table public.projects add column if not exists parent_id uuid references public.projects(id) on delete set null;
alter table public.projects add column if not exists kind text not null default 'sag';
alter table public.projects drop constraint if exists projects_kind_check;
alter table public.projects add constraint projects_kind_check check (kind in ('sag','projekt','entreprise'));
create index if not exists projects_parent_idx on public.projects(parent_id);

create or replace function private.projects_parent_guard() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.parent_id is not null then
    if new.parent_id = new.id then raise exception 'Et projekt kan ikke være sit eget overpunkt'; end if;
    if not exists (select 1 from public.projects p where p.id = new.parent_id and p.company_id = new.company_id and p.kind = 'projekt') then
      raise exception 'Entreprisen skal ligge under et projekt i samme virksomhed';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists projects_parent_guard on public.projects;
create trigger projects_parent_guard before insert or update of parent_id, company_id on public.projects for each row execute function private.projects_parent_guard();

create table if not exists public.tilsyn_rounds (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_by uuid default auth.uid(),
  note text check (note is null or char_length(note) <= 2000)
);
create index if not exists tilsyn_rounds_proj on public.tilsyn_rounds(project_id, started_at desc);
alter table public.tilsyn_rounds enable row level security;
create policy tr_select on public.tilsyn_rounds for select to authenticated using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy tr_insert on public.tilsyn_rounds for insert to authenticated with check (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy tr_update on public.tilsyn_rounds for update to authenticated using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or created_by = auth.uid())) with check (company_id = (select private.my_company_id()));
create policy tr_delete on public.tilsyn_rounds for delete to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager()));
revoke all on public.tilsyn_rounds from anon;
grant select, insert, update, delete on public.tilsyn_rounds to authenticated;
alter table public.photo_entries add column if not exists round_id uuid references public.tilsyn_rounds(id) on delete set null;
create index if not exists photo_entries_round on public.photo_entries(round_id) where round_id is not null;

create or replace function public.bygherre_overview() returns jsonb language plpgsql stable security definer set search_path = 'public' as $$
declare me uuid := private.my_company_id();
begin
  if me is null or not (private.is_admin() or private.is_pl()) then raise exception 'Kun admin eller projektleder kan se overblikket'; end if;
  return coalesce((select jsonb_agg(x order by x->>'name') from (
    select jsonb_build_object(
      'id', p.id, 'parent_id', p.parent_id, 'kind', p.kind, 'name', p.name, 'case_number', p.case_number,
      'entreprenorer', coalesce((select jsonb_agg(c.name order by c.name) from project_companies pc join companies c on c.id = pc.company_id where pc.project_id = p.id and pc.status = 'active'), '[]'::jsonb),
      'open_dev', (select count(*) from photo_entries e where e.project_id = p.id and e.kind = 'ks' and e.category = 'Afvigelse' and e.dev_closed_at is null and e.safety_level is null),
      'red', (select count(*) from photo_entries e where e.project_id = p.id and e.kind = 'ks' and e.safety_level = 'roed' and e.safety_closed_at is null),
      'yellow', (select count(*) from photo_entries e where e.project_id = p.id and e.kind = 'ks' and e.safety_level = 'gul' and e.safety_closed_at is null),
      'overdue', (select count(*) from photo_entries e where e.project_id = p.id and e.kind = 'ks' and e.due_date < current_date and e.dev_closed_at is null and e.safety_closed_at is null and (e.category = 'Afvigelse' or e.safety_level is not null)),
      'oldest_open', (select min(e.created_at)::date from photo_entries e where e.project_id = p.id and e.kind = 'ks' and ((e.category = 'Afvigelse' and e.dev_closed_at is null) or (e.safety_level is not null and e.safety_closed_at is null))),
      'closed_30', (select count(*) from photo_entries e where e.project_id = p.id and e.kind = 'ks' and (e.dev_closed_at > now() - interval '30 days' or e.safety_closed_at > now() - interval '30 days')),
      'rounds_30', (select count(*) from tilsyn_rounds r where r.project_id = p.id and r.started_at > now() - interval '30 days'),
      'last_round', (select max(r.started_at)::date from tilsyn_rounds r where r.project_id = p.id)
    ) x from projects p where p.company_id = me and p.kind in ('projekt','entreprise') and p.status = 'aktiv') t), '[]'::jsonb);
end $$;
revoke execute on function public.bygherre_overview() from anon, public;
grant execute on function public.bygherre_overview() to authenticated;

-- Rettelse (applied as bygherre_overview_green_fix): grønne sikkerhedspunkter tæller ikke som åbne;
-- kun røde/gule sikkerhedspunkter og åbne afvigelser indgår i overdue/oldest_open.
