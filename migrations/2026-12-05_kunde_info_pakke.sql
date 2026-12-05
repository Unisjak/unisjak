-- Superadmin: virksomhedsinfo (fra CVR), pakke ved oprettelse, slet kunde. Vagtplan fjernes helt.

-- 1) Virksomhedsinfo i én jsonb (cvr, adresse, telefon, mail, branche, ansatte, startet, EAN, faktura-mail, kontakt, note)
alter table public.companies add column if not exists info jsonb not null default '{}'::jsonb;
alter table public.companies drop constraint if exists companies_info_chk;
alter table public.companies add constraint companies_info_chk check (jsonb_typeof(info) = 'object' and pg_column_size(info) < 6000);

create or replace function private.sa_clean_info(p jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, left(btrim(v), case when k = 'note' then 2000 else 200 end)), '{}'::jsonb)
  from (select e.key k, e.value #>> '{}' v from jsonb_each(coalesce(p, '{}'::jsonb)) e
         where e.key in ('cvr','address','zip','city','phone','email','industry','employees','started','ean','billing_email','contact','note')
           and jsonb_typeof(e.value) in ('string','number')) t
  where btrim(coalesce(v, '')) <> ''
$$;

-- 2) Opret kunde: ingen branche (alle er håndværk), men info
drop function if exists public.sa_create_company(text, text, text, text, integer, integer, jsonb, jsonb);
create or replace function public.sa_create_company(p_name text, p_admin_name text, p_admin_email text, p_max_int integer default 25, p_max_guest integer default 10, p_modules jsonb default '{}'::jsonb, p_labels jsonb default '{}'::jsonb, p_info jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare cid uuid := gen_random_uuid(); pid uuid := gen_random_uuid(); e text := lower(btrim(coalesce(p_admin_email, '')));
        n text := btrim(coalesce(p_admin_name, ''));
begin
  if not private.is_superadmin() then raise exception 'Ingen adgang'; end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'Skriv et navn på virksomheden'; end if;
  if char_length(n) < 2 then raise exception 'Skriv navnet på første admin'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Skriv en gyldig e-mailadresse'; end if;
  if exists (select 1 from auth.users u join public.profiles p on p.id = u.id where lower(u.email) = e) then
    raise exception 'E-mailen tilhører allerede en bruger i UniSjak';
  end if;
  if exists (select 1 from public.invitations where email = e and accepted_at is null) then
    raise exception 'E-mailen har allerede en åben invitation';
  end if;
  insert into public.companies (id, name, industry, industry_locked, max_interne_brugere, max_gaestebrugere, modules, labels, info)
    values (cid, left(btrim(p_name), 120), 'haandvaerk', true, greatest(1, coalesce(p_max_int, 25)), greatest(0, coalesce(p_max_guest, 10)),
            coalesce(private.sa_clean_json(p_modules, 2000), '{}'::jsonb), coalesce(private.sa_clean_json(p_labels, 4000), '{}'::jsonb), private.sa_clean_info(p_info));
  insert into public.profiles (id, company_id, full_name, role, is_draft) values (pid, cid, left(n, 120), 'admin', true);
  insert into public.invitations (company_id, email, full_name, role, invited_by, profile_id)
    values (cid, e, left(n, 120), 'admin', auth.uid(), pid);
  return cid;
end $$;

-- 3) Ret kunde (med info)
drop function if exists public.sa_update_company(uuid, text, integer, integer, jsonb, jsonb, timestamptz);
create or replace function public.sa_update_company(p_id uuid, p_name text default null, p_max_int integer default null, p_max_guest integer default null, p_modules jsonb default null, p_labels jsonb default null, p_trial_ends timestamptz default null, p_info jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_superadmin() then raise exception 'Ingen adgang'; end if;
  update public.companies c set
    name = coalesce(nullif(left(btrim(p_name), 120), ''), c.name),
    max_interne_brugere = coalesce(greatest(0, p_max_int), c.max_interne_brugere),
    max_gaestebrugere = coalesce(greatest(0, p_max_guest), c.max_gaestebrugere),
    modules = coalesce(private.sa_clean_json(p_modules, 2000), c.modules),
    labels = coalesce(private.sa_clean_json(p_labels, 4000), c.labels),
    trial_ends_at = coalesce(p_trial_ends, c.trial_ends_at),
    info = case when p_info is null then c.info else private.sa_clean_info(p_info) end
   where c.id = p_id;
  if not found then raise exception 'Kunden findes ikke'; end if;
end $$;

-- 4) Lister og enkeltopslag returnerer også info
drop function if exists public.sa_list_companies();
create or replace function public.sa_list_companies()
returns table(id uuid, name text, industry text, created_at timestamptz, trial_ends_at timestamptz, max_interne integer, max_gaest integer, n_interne integer, n_gaest integer, modules jsonb, labels jsonb, admins jsonb, info jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_superadmin() then raise exception 'Ingen adgang'; end if;
  return query
  select c.id, c.name, c.industry, c.created_at, c.trial_ends_at, c.max_interne_brugere, c.max_gaestebrugere,
         (select count(*)::int from public.profiles p where p.company_id = c.id and p.active and p.role::text <> 'gaest'),
         (select count(*)::int from public.profiles p where p.company_id = c.id and p.active and p.role::text = 'gaest'),
         c.modules, c.labels,
         coalesce((select jsonb_agg(jsonb_build_object('name', p.full_name, 'draft', p.is_draft,
                    'email', coalesce((select u.email from auth.users u where u.id = p.id),
                                      (select i.email from public.invitations i where i.profile_id = p.id and i.accepted_at is null limit 1)))
                   order by p.created_at)
                   from public.profiles p where p.company_id = c.id and p.role::text = 'admin' and p.active), '[]'::jsonb),
         c.info
    from public.companies c order by c.created_at desc;
end $$;
drop function if exists public.sa_company_one(uuid);
create or replace function public.sa_company_one(p_id uuid)
returns table(id uuid, name text, industry text, created_at timestamptz, trial_ends_at timestamptz, max_interne integer, max_gaest integer, n_interne integer, n_gaest integer, modules jsonb, labels jsonb, admins jsonb, info jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_superadmin() then raise exception 'Ingen adgang'; end if;
  return query
  select c.id, c.name, c.industry, c.created_at, c.trial_ends_at, c.max_interne_brugere, c.max_gaestebrugere,
         (select count(*)::int from public.profiles p where p.company_id = c.id and p.active and p.role::text <> 'gaest'),
         (select count(*)::int from public.profiles p where p.company_id = c.id and p.active and p.role::text = 'gaest'),
         c.modules, c.labels,
         coalesce((select jsonb_agg(jsonb_build_object('name', p.full_name, 'draft', p.is_draft,
                    'email', coalesce((select u.email from auth.users u where u.id = p.id),
                                      (select i.email from public.invitations i where i.profile_id = p.id and i.accepted_at is null limit 1)))
                   order by p.created_at)
                   from public.profiles p where p.company_id = c.id and p.role::text = 'admin' and p.active), '[]'::jsonb),
         c.info
    from public.companies c where c.id = p_id;
end $$;
revoke all on function public.sa_create_company(text,text,text,integer,integer,jsonb,jsonb,jsonb), public.sa_update_company(uuid,text,integer,integer,jsonb,jsonb,timestamptz,jsonb), public.sa_list_companies(), public.sa_company_one(uuid) from public, anon;
grant execute on function public.sa_create_company(text,text,text,integer,integer,jsonb,jsonb,jsonb), public.sa_update_company(uuid,text,integer,integer,jsonb,jsonb,timestamptz,jsonb), public.sa_list_companies(), public.sa_company_one(uuid) to authenticated;

-- 5) Slet kunde (kun superadmin; navnet skal skrives som bekræftelse). Kan ikke fortrydes.
create or replace function public.sa_delete_company(p_id uuid, p_confirm text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.companies; uids uuid[]; n_users int; n_proj int;
begin
  if not private.is_superadmin() then raise exception 'Ingen adgang'; end if;
  select * into c from public.companies where id = p_id;
  if c.id is null then raise exception 'Kunden findes ikke'; end if;
  if lower(btrim(coalesce(p_confirm, ''))) <> lower(btrim(c.name)) then raise exception 'Navnet passer ikke – kunden er ikke slettet'; end if;
  if exists (select 1 from public.profiles p where p.company_id = p_id and p.id = auth.uid()) then raise exception 'Du kan ikke slette din egen virksomhed'; end if;
  select coalesce(array_agg(id), '{}') into uids from public.profiles where company_id = p_id;
  n_users := coalesce(array_length(uids, 1), 0);
  select count(*) into n_proj from public.projects where company_id = p_id;
  delete from storage.objects where (storage.foldername(name))[1] = p_id::text;
  delete from public.companies where id = p_id;     -- sletter sager, timer, fotos, planer m.m. via cascade
  delete from auth.users where id = any(uids);      -- logins til kundens brugere
  return jsonb_build_object('name', c.name, 'users', n_users, 'projects', n_proj);
end $$;
revoke all on function public.sa_delete_company(uuid, text) from public, anon;
grant execute on function public.sa_delete_company(uuid, text) to authenticated;

-- 6) Vagtplan fjernes helt (tabeller, funktioner). Ugeplan (plan_*) berøres ikke.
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
            'desc', concat_ws(E'\\n', pj.name, m.note)))
       from public.meetings m left join public.projects pj on pj.id = m.project_id
      where m.company_id = v_co and m.starts_at >= v_from and m.starts_at < v_to
        and (m.created_by = v_user or exists (select 1 from public.meeting_invitees i where i.meeting_id = m.id and i.user_id = v_user))), '[]'::jsonb);

  v_ev := v_ev || coalesce((select jsonb_agg(jsonb_build_object('uid', 'a-' || a.id, 'date', a.work_date,
            'title', 'Fravær: ' || case a.kind when 'syg' then 'syg' when 'ferie' then 'ferie' when 'barn_syg' then 'barns sygedag' when 'afspadsering' then 'afspadsering' else 'andet' end))
       from public.absences a where a.user_id = v_user and a.company_id = v_co and a.work_date >= v_from and a.work_date < v_to), '[]'::jsonb);

  if v_role <> 'gaest' then
    v_ev := v_ev || coalesce((select jsonb_agg(jsonb_build_object('uid', 'p-' || c.id, 'date', c.work_date,
              'title', coalesce(nullif(coalesce(tr.names ->> 'da', (select x.value from jsonb_each_text(tr.names) x limit 1)), ''), 'Arbejde') || coalesce(' – ' || z.name, ''),
              'desc', concat_ws(E'\\n', pj.name, cr.name, c.note)))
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
              'end', x.starts_at + make_interval(mins => x.duration_min), 'desc', concat_ws(E'\\n', ac.name, x.note)))
         from public.crm_appointments x left join public.crm_accounts ac on ac.id = x.account_id
        where not x.done and x.starts_at >= v_from and x.starts_at < v_to), '[]'::jsonb);
    v_ev := v_ev || coalesce((select jsonb_agg(jsonb_build_object('uid', 'f-' || ac.id, 'title', 'Opfølgning: ' || ac.name, 'date', ac.next_followup))
         from public.crm_accounts ac where ac.next_followup >= v_from and ac.next_followup < v_to), '[]'::jsonb);
  end if;

  return jsonb_build_object('name', coalesce(v_name, 'UniSjak'), 'events', v_ev);
end $$;

do $$ declare r record; begin
  for r in select p.oid::regprocedure f from pg_proc p where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
           and p.proname in ('cancel_swap','decide_swap','decline_swap','request_swap','swap_candidates','take_swap','swap_eligible','clock_guard') loop
    execute 'drop function if exists ' || r.f || ' cascade';
  end loop;
end $$;
drop table if exists public.shift_swaps cascade;
drop table if exists public.time_clock cascade;
drop table if exists public.shifts cascade;
drop table if exists public.employee_roles cascade;
drop table if exists public.availability cascade;
drop table if exists public.shift_roles cascade;
