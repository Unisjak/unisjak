-- Møder, kalenderlink (ICS) og samlet kalender for kunderne
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  starts_at timestamptz not null,
  duration_min int not null default 60 check (duration_min between 5 and 720),
  location text check (location is null or char_length(location) <= 200),
  note text check (note is null or char_length(note) <= 2000),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists meetings_company_start_idx on public.meetings (company_id, starts_at);
create table if not exists public.meeting_invitees (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_id uuid not null,
  primary key (meeting_id, user_id)
);
create index if not exists meeting_invitees_user_idx on public.meeting_invitees (user_id);
create table if not exists public.calendar_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now()
);
alter table public.meetings enable row level security;
alter table public.meeting_invitees enable row level security;
alter table public.calendar_tokens enable row level security;   -- ingen politikker: kun via funktionerne nedenfor
grant select, insert, update, delete on public.meetings to authenticated;
grant select, insert, delete on public.meeting_invitees to authenticated;

create or replace function private.cal_company() returns uuid language sql stable security definer set search_path = '' as
$$ select coalesce((select private.my_company_id()), (select private.guest_company_id())) $$;

create or replace function private.meeting_owner(p_id uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.meetings m where m.id = p_id and m.company_id = (select private.cal_company())
                   and (m.created_by = auth.uid() or (select private.is_manager()))) $$;

create or replace function private.meeting_visible(p_id uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.meetings m where m.id = p_id and m.company_id = (select private.cal_company())
                   and (m.created_by = auth.uid() or (select private.is_manager())
                        or exists (select 1 from public.meeting_invitees i where i.meeting_id = m.id and i.user_id = auth.uid()))) $$;

create or replace function private.meeting_can_create(p_company uuid, p_project uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select p_company = (select private.cal_company())
      and ((select private.is_manager()) or (p_project is not null and (select private.tilsyn_member(p_project)))) $$;

create or replace function private.invitee_ok(p_meeting uuid, p_user uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.meetings m
                   join public.profiles pr on pr.id = p_user and pr.active and pr.company_id = m.company_id
                  where m.id = p_meeting
                    and ((select private.is_manager()) or p_user = auth.uid()
                         or (m.project_id is not null and exists (select 1 from public.project_members pm where pm.project_id = m.project_id and pm.user_id = p_user)))) $$;

drop policy if exists meetings_select on public.meetings;
create policy meetings_select on public.meetings for select to authenticated
  using (created_by = (select auth.uid()) or (select private.meeting_visible(id)));
drop policy if exists meetings_insert on public.meetings;
create policy meetings_insert on public.meetings for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.meeting_can_create(company_id, project_id)));
drop policy if exists meetings_update on public.meetings;
create policy meetings_update on public.meetings for update to authenticated
  using ((select private.meeting_owner(id))) with check ((select private.meeting_can_create(company_id, project_id)));
drop policy if exists meetings_delete on public.meetings;
create policy meetings_delete on public.meetings for delete to authenticated using ((select private.meeting_owner(id)));

drop policy if exists mi_select on public.meeting_invitees;
create policy mi_select on public.meeting_invitees for select to authenticated
  using (user_id = (select auth.uid()) or (select private.meeting_visible(meeting_id)));
drop policy if exists mi_insert on public.meeting_invitees;
create policy mi_insert on public.meeting_invitees for insert to authenticated
  with check ((select private.meeting_owner(meeting_id)) and (select private.invitee_ok(meeting_id, user_id))
              and company_id = (select private.cal_company()));
drop policy if exists mi_delete on public.meeting_invitees;
create policy mi_delete on public.meeting_invitees for delete to authenticated using ((select private.meeting_owner(meeting_id)));

-- Hvem kan jeg invitere? Ledere: hele virksomheden. Bygherre/tilsyn: kun dem på sagen.
create or replace function public.meeting_people(p_project uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_co uuid := (select private.cal_company());
begin
  if v_co is null then raise exception 'Ingen adgang'; end if;
  if (select private.is_manager()) then
    return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.full_name, ''), 'Uden navn'), 'guest', p.role::text = 'gaest') order by p.full_name)
                       from public.profiles p where p.company_id = v_co and p.active and not coalesce(p.is_superadmin, false)), '[]'::jsonb);
  end if;
  if p_project is not null and (select private.tilsyn_member(p_project)) then
    return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.full_name, ''), 'Uden navn'), 'guest', p.role::text = 'gaest') order by p.full_name)
                       from public.project_members pm join public.profiles p on p.id = pm.user_id and p.active
                      where pm.project_id = p_project and p.company_id = v_co), '[]'::jsonb);
  end if;
  return '[]'::jsonb;
end $$;
grant execute on function public.meeting_people(uuid) to authenticated;

-- Privat kalenderlink
create or replace function public.calendar_link() returns text language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id = auth.uid() and active) then raise exception 'Ingen adgang'; end if;
  select token into t from public.calendar_tokens where user_id = auth.uid();
  if t is null then
    t := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    insert into public.calendar_tokens (user_id, token) values (auth.uid(), t);
  end if;
  return t;
end $$;
create or replace function public.calendar_link_reset() returns text language plpgsql security definer set search_path = '' as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id = auth.uid() and active) then raise exception 'Ingen adgang'; end if;
  insert into public.calendar_tokens (user_id, token) values (auth.uid(), t)
    on conflict (user_id) do update set token = excluded.token, created_at = now();
  return t;
end $$;
grant execute on function public.calendar_link() to authenticated;
grant execute on function public.calendar_link_reset() to authenticated;

-- Indhold til kalenderlinket (kaldes kun af serveren med service-nøglen)
create or replace function public.cal_feed(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid; v_co uuid; v_sa boolean; v_name text; v_role text;
  v_from date := current_date - 30; v_to date := current_date + 365;
  v_ev jsonb := '[]'::jsonb;
begin
  select t.user_id into v_user from public.calendar_tokens t where t.token = p_token;
  if v_user is null then return null; end if;
  select p.company_id, coalesce(p.is_superadmin, false), p.full_name, p.role::text into v_co, v_sa, v_name, v_role
    from public.profiles p where p.id = v_user and p.active;
  if not found then return null; end if;

  v_ev := v_ev || coalesce((select jsonb_agg(jsonb_build_object('uid', 'm-' || m.id, 'title', m.title, 'start', m.starts_at,
            'end', m.starts_at + make_interval(mins => m.duration_min), 'loc', m.location,
            'desc', concat_ws(E'\n', pj.name, m.note)))
       from public.meetings m left join public.projects pj on pj.id = m.project_id
      where m.company_id = v_co and m.starts_at >= v_from and m.starts_at < v_to
        and (m.created_by = v_user or exists (select 1 from public.meeting_invitees i where i.meeting_id = m.id and i.user_id = v_user))), '[]'::jsonb);

  v_ev := v_ev || coalesce((select jsonb_agg(jsonb_build_object('uid', 'a-' || a.id, 'date', a.work_date,
            'title', 'Fravær: ' || case a.kind when 'syg' then 'syg' when 'ferie' then 'ferie' when 'barn_syg' then 'barns sygedag' when 'afspadsering' then 'afspadsering' else 'andet' end))
       from public.absences a where a.user_id = v_user and a.company_id = v_co and a.work_date >= v_from and a.work_date < v_to), '[]'::jsonb);

  if v_role <> 'gaest' then
    v_ev := v_ev || coalesce((select jsonb_agg(jsonb_build_object('uid', 's-' || s.id, 'title', 'Vagt' || coalesce(' – ' || pj.name, ''),
              'start', ((s.shift_date + s.start_time) at time zone 'Europe/Copenhagen'),
              'end', ((s.shift_date + case when s.end_time <= s.start_time then interval '1 day' else interval '0' end + s.end_time) at time zone 'Europe/Copenhagen'),
              'desc', s.note))
         from public.shifts s left join public.projects pj on pj.id = s.project_id
        where s.user_id = v_user and s.company_id = v_co and s.published and s.shift_date >= v_from and s.shift_date < v_to), '[]'::jsonb);

    v_ev := v_ev || coalesce((select jsonb_agg(jsonb_build_object('uid', 'p-' || c.id, 'date', c.work_date,
              'title', coalesce(nullif(coalesce(tr.names ->> 'da', (select x.value from jsonb_each_text(tr.names) x limit 1)), ''), 'Arbejde') || coalesce(' – ' || z.name, ''),
              'desc', concat_ws(E'\n', pj.name, cr.name, c.note)))
         from public.plan_cells c
         left join public.plan_trades tr on tr.id = c.trade_id
         left join public.plan_zones z on z.id = c.zone_id
         left join public.plan_crews cr on cr.id = c.crew_id
         left join public.projects pj on pj.id = c.project_id
        where c.company_id = v_co and c.status <> 'stoppet' and c.work_date >= v_from and c.work_date < v_to
          and ((c.crew_id is not null and exists (select 1 from public.plan_crew_members m where m.crew_id = c.crew_id and m.user_id = v_user))
               or (c.crew_id is null and exists (select 1 from public.project_members pm where pm.project_id = c.project_id and pm.user_id = v_user)))), '[]'::jsonb);
  end if;

  if v_sa then
    v_ev := v_ev || coalesce((select jsonb_agg(jsonb_build_object('uid', 'c-' || x.id, 'title', x.title, 'start', x.starts_at,
              'end', x.starts_at + make_interval(mins => x.duration_min), 'desc', concat_ws(E'\n', ac.name, x.note)))
         from public.crm_appointments x left join public.crm_accounts ac on ac.id = x.account_id
        where not x.done and x.starts_at >= v_from and x.starts_at < v_to), '[]'::jsonb);
    v_ev := v_ev || coalesce((select jsonb_agg(jsonb_build_object('uid', 'f-' || ac.id, 'title', 'Opfølgning: ' || ac.name, 'date', ac.next_followup))
         from public.crm_accounts ac where ac.next_followup >= v_from and ac.next_followup < v_to), '[]'::jsonb);
  end if;

  return jsonb_build_object('name', coalesce(v_name, 'UniSjak'), 'events', v_ev);
end $$;
revoke all on function public.cal_feed(text) from public, anon, authenticated;
grant execute on function public.cal_feed(text) to service_role;

do $$ begin alter publication supabase_realtime add table public.meetings; exception when others then null; end $$;
