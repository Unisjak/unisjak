-- Aktivitetslog pr. virksomhed: hvem har oprettet, rettet og slettet hvad og hvornår.
-- Krav fra store kunder og offentlige bygherrer (sporbarhed). Kun virksomhedens admin kan læse loggen.
-- Loggen skrives af triggere (security definer), så ingen bruger kan rette eller slette i den.

create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  company_id uuid not null,
  at timestamptz not null default now(),
  actor uuid,                        -- auth.uid(); null = system/automatik
  action text not null check (action in ('opret','ret','slet','support')),
  entity text not null,              -- tabelnavn, fx time_entries
  entity_id text,
  project_id uuid,
  subject_user uuid,                 -- den medarbejder rækken handler om (fx timernes ejer)
  label text,                        -- kort beskrivelse af rækken
  changes jsonb                      -- ved ret: {felt: [før, efter]}
);
create index if not exists activity_log_company_at on public.activity_log (company_id, at desc);
create index if not exists activity_log_entity on public.activity_log (company_id, entity, entity_id);

alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon, authenticated;
grant select on public.activity_log to authenticated;
drop policy if exists activity_log_admin_read on public.activity_log;
create policy activity_log_admin_read on public.activity_log for select to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_admin()));

-- Kort værdi til loggen (lange tekster/json forkortes)
create or replace function private.al_short(v jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case
    when v is null or v = 'null'::jsonb then null
    when jsonb_typeof(v) in ('object','array') then
      case when length(v::text) > 300 then to_jsonb('[ændret]'::text) else v end
    when jsonb_typeof(v) = 'string' and length(v #>> '{}') > 300 then to_jsonb(left(v #>> '{}', 300) || '…')
    else v end
$$;

create or replace function private.log_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  o jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  v_co uuid := nullif(r->>'company_id', '')::uuid;
  v_changes jsonb := null;
  v_label text;
  k text;
  skip text[] := array['updated_at','edited_at','created_at','prog_at','prog_done_m','prog_done_wells','prog_total_m','prog_total_wells','search_path','tiles'];
begin
  if v_co is null then return null; end if;
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(r) loop
      if k <> all(skip) and (r->k) is distinct from (o->k) then
        v_changes := coalesce(v_changes, '{}'::jsonb) || jsonb_build_object(k, jsonb_build_array(private.al_short(o->k), private.al_short(r->k)));
      end if;
    end loop;
    if v_changes is null then return null; end if;   -- intet der betyder noget er ændret
  end if;
  v_label := left(coalesce(r->>'name', r->>'title', r->>'full_name', r->>'sag_name', r->>'text', r->>'category', r->>'email', r->>'kind', ''), 120);
  if r ? 'work_date' and r->>'work_date' is not null then
    v_label := btrim(v_label || ' ' || (r->>'work_date') || coalesce(' · ' || (r->>'hours') || ' t', ''));
  end if;
  insert into public.activity_log (company_id, actor, action, entity, entity_id, project_id, subject_user, label, changes)
  values (v_co, auth.uid(),
          case tg_op when 'INSERT' then 'opret' when 'UPDATE' then 'ret' else 'slet' end,
          tg_table_name,
          coalesce(r->>'id', r->>'project_id'),
          nullif(coalesce(r->>'project_id', case when tg_table_name = 'projects' then r->>'id' end), '')::uuid,
          nullif(coalesce(r->>'user_id', r->>'profile_id', case when tg_table_name = 'profiles' then r->>'id' end), '')::uuid,
          nullif(v_label, ''),
          v_changes);
  return null;
exception when others then
  return null;   -- loggen må aldrig stoppe en registrering
end $$;
revoke all on function private.log_activity() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['time_entries','absences','photo_entries','ks_updates','projects','profiles','invitations',
    'project_companies','project_participants','tasks','work_cards','customers','quotes','invoices','payroll_exports',
    'payroll_corrections','week_approvals','tilsyn_rounds','tegninger','site_maps','material_usage','meetings'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists zz_activity_log on public.%I', t);
      execute format('create trigger zz_activity_log after insert or update or delete on public.%I for each row execute function private.log_activity()', t);
    end if;
  end loop;
end $$;

-- Liste til admin (med navne), nyeste først. Filtre er valgfrie.
create or replace function public.activity_log_list(p_from date default null, p_to date default null, p_user uuid default null,
  p_entity text default null, p_project uuid default null, p_limit int default 200, p_offset int default 0)
returns table (id bigint, at timestamptz, action text, entity text, entity_id text, label text, changes jsonb,
  actor uuid, actor_name text, subject_user uuid, subject_name text, project_id uuid, project_name text)
language plpgsql stable security definer set search_path = '' as $$
declare v_co uuid := private.my_company_id();
begin
  if v_co is null or not private.is_admin() then raise exception 'Kun admin kan se aktivitetsloggen'; end if;
  return query
    select l.id, l.at, l.action, l.entity, l.entity_id, l.label, l.changes,
           l.actor, case when l.action = 'support' then 'UniSjak support' else coalesce(a.full_name, case when l.actor is null then 'System' else 'Ukendt bruger' end) end,
           l.subject_user, s.full_name, l.project_id, p.name
    from public.activity_log l
    left join public.profiles a on a.id = l.actor
    left join public.profiles s on s.id = l.subject_user
    left join public.projects p on p.id = l.project_id
    where l.company_id = v_co
      and (p_from is null or l.at >= p_from::timestamptz)
      and (p_to is null or l.at < (p_to + 1)::timestamptz)
      and (p_user is null or l.actor = p_user or l.subject_user = p_user)
      and (p_entity is null or l.entity = p_entity)
      and (p_project is null or l.project_id = p_project)
    order by l.at desc, l.id desc
    limit least(greatest(coalesce(p_limit, 200), 1), 5000) offset greatest(coalesce(p_offset, 0), 0);
end $$;
revoke all on function public.activity_log_list(date, date, uuid, text, uuid, int, int) from public, anon;
grant execute on function public.activity_log_list(date, date, uuid, text, uuid, int, int) to authenticated;
