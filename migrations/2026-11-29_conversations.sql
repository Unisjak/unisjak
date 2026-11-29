-- Beskedcentral: samtaler (emnetråde) mellem admin ↔ medarbejdere (intern) og admin ↔ bygherre/tilsyn (ekstern, med mail-bro).
-- Principper: kanal (intern/ekstern) låses på hver besked via sammensat fremmednøgle; ALLE skrivninger sker via RPC'er;
-- læsning styres af private.conv_can_read(); admin har adgang til alt i egen virksomhed, alle andre kun som deltager/projektmedlem.

create table if not exists public.conv_threads (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  channel text not null check (channel in ('intern','ekstern')),
  audience text not null default 'valgte' check (audience in ('projekt','valgte')),
  subject text not null check (char_length(btrim(subject)) between 1 and 200),
  status text not null default 'open' check (status in ('open','afklaret')),
  agreement text check (agreement is null or char_length(agreement) <= 1000),
  closed_at timestamptz,
  closed_by uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  last_msg_at timestamptz not null default now(),
  last_msg_by uuid,
  unique (id, channel),
  unique (id, company_id),
  check (channel = 'intern' or audience = 'valgte')
);
create index if not exists conv_threads_company_last on public.conv_threads (company_id, last_msg_at desc);
create index if not exists conv_threads_project on public.conv_threads (project_id);

create table if not exists public.conv_participants (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null,
  company_id uuid not null,
  user_id uuid references public.profiles(id) on delete cascade,
  email text,
  name text,
  added_by uuid,
  created_at timestamptz not null default now(),
  foreign key (thread_id, company_id) references public.conv_threads (id, company_id) on delete cascade,
  check ((user_id is not null) <> (email is not null)),
  check (email is null or email = lower(btrim(email)))
);
create unique index if not exists conv_part_user on public.conv_participants (thread_id, user_id) where user_id is not null;
create unique index if not exists conv_part_email on public.conv_participants (thread_id, email) where email is not null;
create index if not exists conv_part_uid on public.conv_participants (user_id);

create table if not exists public.conv_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null,
  company_id uuid not null,
  channel text not null,
  user_id uuid references public.profiles(id) on delete set null,
  from_email text,
  from_name text,
  kind text not null default 'tekst' check (kind in ('tekst','hurtigsvar','beslutning','system','aftale')),
  body text not null default '' check (char_length(body) <= 20000),
  attachments jsonb not null default '[]'::jsonb,
  via text not null default 'app' check (via in ('app','mail')),
  email_message_id text,
  resend_id text unique,
  deleted_at timestamptz,
  deleted_by uuid,
  created_at timestamptz not null default now(),
  foreign key (thread_id, channel) references public.conv_threads (id, channel) on delete cascade,
  foreign key (thread_id, company_id) references public.conv_threads (id, company_id) on delete cascade
);
create index if not exists conv_msgs_thread on public.conv_messages (thread_id, created_at desc);

create table if not exists public.conv_links (
  thread_id uuid not null,
  company_id uuid not null,
  subject_type text not null check (subject_type in ('photo','task')),
  subject_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (thread_id, subject_type, subject_id),
  foreign key (thread_id, company_id) references public.conv_threads (id, company_id) on delete cascade
);
create index if not exists conv_links_subject on public.conv_links (subject_type, subject_id);

create table if not exists public.conv_reads (
  thread_id uuid not null references public.conv_threads (id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (thread_id, user_id)
);

create table if not exists public.conv_queue (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.conv_threads (id) on delete cascade,
  message_id uuid not null references public.conv_messages (id) on delete cascade,
  channel text not null check (channel in ('push','mail')),
  user_id uuid references public.profiles(id) on delete cascade,
  email text,
  name text,
  due_at timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at timestamptz,
  skipped boolean not null default false,
  attempts int not null default 0,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists conv_queue_due on public.conv_queue (due_at) where sent_at is null and not skipped;

create table if not exists public.conv_quarantine (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.conv_threads (id) on delete cascade,
  company_id uuid not null,
  from_email text not null,
  from_name text,
  subject text,
  body text not null default '',
  attachments jsonb not null default '[]'::jsonb,
  resend_id text unique,
  message_id text,
  reason text,
  status text not null default 'afventer' check (status in ('afventer','godkendt','afvist')),
  created_at timestamptz not null default now()
);

-- ---------- rettigheder ----------
create or replace function private.conv_can_read(p_thread uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conv_threads t where t.id = p_thread and (
    (t.company_id = (select private.my_company_id()) and (select private.is_admin()))
    or (t.channel = 'intern' and t.company_id = (select private.my_company_id()) and (
          exists (select 1 from public.conv_participants p where p.thread_id = t.id and p.user_id = (select auth.uid()))
          or (t.audience = 'projekt' and t.project_id is not null and (select private.is_project_member(t.project_id)))))
    or (t.channel = 'ekstern' and t.company_id = (select private.guest_company_id())
          and exists (select 1 from public.conv_participants p where p.thread_id = t.id and p.user_id = (select auth.uid())))
  ))
$$;

create or replace function private.conv_path_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
    then exists (select 1 from public.conv_threads t
                  where t.id = (split_part(p_name, '/', 2))::uuid and t.company_id = (split_part(p_name, '/', 1))::uuid
                    and private.conv_can_read(t.id))
    else false end
$$;

alter table public.conv_threads enable row level security;
alter table public.conv_participants enable row level security;
alter table public.conv_messages enable row level security;
alter table public.conv_links enable row level security;
alter table public.conv_reads enable row level security;
alter table public.conv_queue enable row level security;
alter table public.conv_quarantine enable row level security;

drop policy if exists conv_threads_select on public.conv_threads;
create policy conv_threads_select on public.conv_threads for select to authenticated using ((select private.conv_can_read(id)));
drop policy if exists conv_part_select on public.conv_participants;
create policy conv_part_select on public.conv_participants for select to authenticated using ((select private.conv_can_read(thread_id)));
drop policy if exists conv_msgs_select on public.conv_messages;
create policy conv_msgs_select on public.conv_messages for select to authenticated using ((select private.conv_can_read(thread_id)));
drop policy if exists conv_links_select on public.conv_links;
create policy conv_links_select on public.conv_links for select to authenticated using ((select private.conv_can_read(thread_id)));
drop policy if exists conv_reads_select on public.conv_reads;
create policy conv_reads_select on public.conv_reads for select to authenticated
  using ((select private.conv_can_read(thread_id)) and (user_id = (select auth.uid()) or (select private.is_admin())));
drop policy if exists conv_quar_select on public.conv_quarantine;
create policy conv_quar_select on public.conv_quarantine for select to authenticated
  using (company_id = (select private.my_company_id()) and (select private.is_admin()));
-- conv_queue: ingen politikker = kun service-nøglen

revoke all on public.conv_threads, public.conv_participants, public.conv_messages, public.conv_links, public.conv_reads, public.conv_queue, public.conv_quarantine from anon, authenticated;
grant select on public.conv_threads, public.conv_participants, public.conv_messages, public.conv_links, public.conv_reads, public.conv_quarantine to authenticated;

-- ---------- hjælpere ----------
create or replace function private.conv_clean_attach(p_attach jsonb, p_company uuid, p_thread uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare a jsonb; out jsonb := '[]'::jsonb; pre text := p_company::text || '/' || p_thread::text || '/'; n int := 0;
begin
  if p_attach is null or jsonb_typeof(p_attach) <> 'array' then return '[]'::jsonb; end if;
  for a in select * from jsonb_array_elements(p_attach) loop
    n := n + 1; if n > 10 then raise exception 'Højst 10 bilag pr. besked'; end if;
    if jsonb_typeof(a) <> 'object' or left(coalesce(a->>'path', ''), length(pre)) <> pre or (a->>'path') like '%..%' then raise exception 'Ugyldigt bilag'; end if;
    out := out || jsonb_build_array(jsonb_build_object('path', a->>'path', 'name', left(coalesce(a->>'name', 'fil'), 200),
             'size', coalesce((a->>'size')::bigint, 0), 'type', left(coalesce(a->>'type', ''), 100)));
  end loop;
  return out;
end $$;

-- opretter beskeden, opdaterer tråden og lægger notifikationer i køen
create or replace function private.conv_add_message(p_thread uuid, p_user uuid, p_from_email text, p_from_name text, p_kind text,
    p_body text, p_attach jsonb, p_via text, p_email_msgid text, p_resend text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t public.conv_threads; m uuid; nm text := p_from_name; r record; sender_email text := lower(nullif(btrim(coalesce(p_from_email, '')), ''));
begin
  select * into t from public.conv_threads where id = p_thread;
  if t.id is null then raise exception 'Samtalen findes ikke'; end if;
  if p_user is not null and nm is null then select full_name into nm from public.profiles where id = p_user; end if;
  insert into public.conv_messages (thread_id, company_id, channel, user_id, from_email, from_name, kind, body, attachments, via, email_message_id, resend_id)
    values (t.id, t.company_id, t.channel, p_user, sender_email, left(nm, 200), p_kind, coalesce(p_body, ''), coalesce(p_attach, '[]'::jsonb), p_via, p_email_msgid, p_resend)
    returning id into m;
  update public.conv_threads set last_msg_at = now(), last_msg_by = p_user where id = t.id;
  if p_user is not null then
    insert into public.conv_reads (thread_id, user_id, last_read_at) values (t.id, p_user, now())
      on conflict (thread_id, user_id) do update set last_read_at = excluded.last_read_at;
  end if;
  if p_kind = 'system' then return m; end if;
  -- modtagere: deltagere (+ admins når afsenderen ikke selv er admin, + projektmedlemmer ved projekt-tråde)
  for r in
    select distinct on (coalesce(x.user_id::text, x.email)) x.user_id, x.email, x.name, x.is_guest
      from (
        select p.user_id, p.email, p.name, coalesce(pr.role::text = 'gaest', false) as is_guest
          from public.conv_participants p left join public.profiles pr on pr.id = p.user_id
         where p.thread_id = t.id and (p.user_id is null or pr.active)
        union all
        select pr.id, null, pr.full_name, false from public.profiles pr
         where pr.company_id = t.company_id and pr.role::text = 'admin' and pr.active
           and (p_user is null or not exists (select 1 from public.profiles s where s.id = p_user and s.role::text = 'admin'))
        union all
        select pr.id, null, pr.full_name, false from public.project_members pm join public.profiles pr on pr.id = pm.user_id
         where t.audience = 'projekt' and t.channel = 'intern' and pm.project_id = t.project_id and pr.active and pr.role::text <> 'gaest'
      ) x
  loop
    continue when r.user_id is not null and r.user_id = p_user;
    continue when r.email is not null and r.email = sender_email;
    if r.user_id is not null then
      insert into public.conv_queue (thread_id, message_id, channel, user_id, name, due_at) values (t.id, m, 'push', r.user_id, r.name, now());
      if t.channel = 'ekstern' and r.is_guest then   -- bygherre med konto: mail hvis beskeden ikke er set efter 5 min
        insert into public.conv_queue (thread_id, message_id, channel, user_id, name, due_at) values (t.id, m, 'mail', r.user_id, r.name, now() + interval '5 minutes');
      end if;
    elsif t.channel = 'ekstern' then                  -- ekstern deltager uden konto: mail med det samme
      insert into public.conv_queue (thread_id, message_id, channel, email, name, due_at) values (t.id, m, 'mail', r.email, r.name, now());
    end if;
  end loop;
  return m;
end $$;
revoke all on function private.conv_add_message(uuid, uuid, text, text, text, text, jsonb, text, text, text) from public, anon, authenticated;

create or replace function private.conv_valid_email(p text) returns boolean language sql immutable as $$
  select p ~ '^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;]+$' and char_length(p) <= 254
$$;

-- tilføj deltagere (brugere og/eller e-mail) – kun efter reglerne for kanalen
create or replace function private.conv_add_parts(p_thread uuid, p_users uuid[], p_emails jsonb, p_by uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare t public.conv_threads; x uuid; e jsonb; em text; pr public.profiles; n int := 0;
begin
  select * into t from public.conv_threads where id = p_thread;
  foreach x in array coalesce(p_users, '{}') loop
    select * into pr from public.profiles where id = x and active and company_id = t.company_id;
    if pr.id is null then raise exception 'Brugeren findes ikke'; end if;
    if t.channel = 'intern' and pr.role::text = 'gaest' then raise exception 'Bygherre/gæster kan ikke deltage i interne samtaler'; end if;
    if t.channel = 'ekstern' and pr.role::text <> 'gaest' and pr.role::text <> 'admin' then raise exception 'Kun bygherre/tilsyn kan deltage i en bygherre-samtale'; end if;
    insert into public.conv_participants (thread_id, company_id, user_id, name, added_by) values (t.id, t.company_id, x, pr.full_name, p_by) on conflict do nothing;
    n := n + 1;
  end loop;
  if p_emails is not null and jsonb_typeof(p_emails) = 'array' and jsonb_array_length(p_emails) > 0 then
    if t.channel <> 'ekstern' then raise exception 'E-mail-deltagere kan kun tilføjes i bygherre-samtaler'; end if;
    for e in select * from jsonb_array_elements(p_emails) loop
      em := lower(btrim(coalesce(e->>'email', '')));
      if not private.conv_valid_email(em) then raise exception 'Ugyldig e-mailadresse: %', left(em, 80); end if;
      insert into public.conv_participants (thread_id, company_id, email, name, added_by) values (t.id, t.company_id, em, left(nullif(btrim(coalesce(e->>'name', '')), ''), 120), p_by) on conflict do nothing;
      n := n + 1;
    end loop;
  end if;
  if (select count(*) from public.conv_participants where thread_id = t.id) > 30 then raise exception 'Højst 30 deltagere'; end if;
  return n;
end $$;
revoke all on function private.conv_add_parts(uuid, uuid[], jsonb, uuid) from public, anon, authenticated;

create or replace function private.conv_add_links(p_thread uuid, p_links jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.conv_threads; l jsonb; ty text; sid uuid;
begin
  if p_links is null or jsonb_typeof(p_links) <> 'array' then return; end if;
  select * into t from public.conv_threads where id = p_thread;
  for l in select * from jsonb_array_elements(p_links) loop
    ty := l->>'type'; sid := (l->>'id')::uuid;
    if ty = 'photo' and not exists (select 1 from public.photo_entries where id = sid and company_id = t.company_id) then raise exception 'KS-punktet findes ikke'; end if;
    if ty = 'task' and not exists (select 1 from public.tasks where id = sid and company_id = t.company_id) then raise exception 'Opgaven findes ikke'; end if;
    if ty not in ('photo', 'task') then raise exception 'Ukendt kobling'; end if;
    insert into public.conv_links (thread_id, company_id, subject_type, subject_id) values (t.id, t.company_id, ty, sid) on conflict do nothing;
  end loop;
end $$;
revoke all on function private.conv_add_links(uuid, jsonb) from public, anon, authenticated;

-- ---------- RPC'er (kaldes af appen) ----------
create or replace function public.conv_open(p_channel text, p_subject text, p_project uuid default null, p_audience text default 'valgte',
    p_users uuid[] default '{}', p_emails jsonb default '[]'::jsonb, p_body text default null, p_links jsonb default '[]'::jsonb, p_attach jsonb default '[]'::jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); adm boolean := private.is_admin(); guest boolean := private.is_guest(); c uuid;
        t uuid; aud text := 'valgte'; subj text := btrim(coalesce(p_subject, '')); att jsonb;
begin
  if u is null then raise exception 'Du er ikke logget ind'; end if;
  c := coalesce(private.my_company_id(), private.guest_company_id());
  if c is null then raise exception 'Ingen adgang'; end if;
  if p_channel not in ('intern', 'ekstern') then raise exception 'Ukendt kanal'; end if;
  if guest and p_channel <> 'ekstern' then raise exception 'Gæster kan kun skrive i bygherre-samtaler'; end if;
  if not guest and p_channel = 'ekstern' and not adm then raise exception 'Kun admin kan starte samtaler med bygherre'; end if;
  if char_length(subj) < 1 or char_length(subj) > 200 then raise exception 'Skriv et emne (højst 200 tegn)'; end if;
  if p_project is not null then
    if guest then raise exception 'Gæster kan ikke vælge projekt'; end if;
    if not exists (select 1 from public.projects where id = p_project and company_id = c) then raise exception 'Projektet findes ikke'; end if;
    if not adm and not private.is_project_member(p_project) then raise exception 'Du er ikke medlem af projektet'; end if;
  end if;
  if p_audience = 'projekt' then
    if p_channel <> 'intern' or p_project is null or not private.is_manager() then raise exception 'Hele projektet kan kun vælges af admin/formand i en intern samtale'; end if;
    aud := 'projekt';
  end if;
  if guest and (coalesce(array_length(p_users, 1), 0) > 0 or jsonb_array_length(coalesce(p_emails, '[]'::jsonb)) > 0 or jsonb_array_length(coalesce(p_links, '[]'::jsonb)) > 0) then
    raise exception 'Gæster kan ikke vælge deltagere eller koblinger';
  end if;
  if not adm and not guest and jsonb_array_length(coalesce(p_emails, '[]'::jsonb)) > 0 then raise exception 'Kun admin kan tilføje e-mail-deltagere'; end if;
  insert into public.conv_threads (company_id, project_id, channel, audience, subject, created_by)
    values (c, p_project, p_channel, aud, subj, u) returning id into t;
  if not adm then
    insert into public.conv_participants (thread_id, company_id, user_id, name, added_by)
      select t, c, u, full_name, u from public.profiles where id = u;
  end if;
  perform private.conv_add_parts(t, p_users, p_emails, u);
  if not guest then perform private.conv_add_links(t, p_links); end if;
  att := private.conv_clean_attach(p_attach, c, t);
  if btrim(coalesce(p_body, '')) <> '' or jsonb_array_length(att) > 0 then
    perform private.conv_add_message(t, u, null, null, 'tekst', left(btrim(coalesce(p_body, '')), 8000), att, 'app', null, null);
  end if;
  return t;
end $$;

create or replace function public.conv_post(p_thread uuid, p_body text default null, p_kind text default 'tekst', p_attach jsonb default '[]'::jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); t public.conv_threads; att jsonb; b text := btrim(coalesce(p_body, '')); m uuid;
begin
  if u is null then raise exception 'Du er ikke logget ind'; end if;
  if not private.conv_can_read(p_thread) then raise exception 'Ingen adgang til samtalen'; end if;
  select * into t from public.conv_threads where id = p_thread;
  if p_kind not in ('tekst', 'hurtigsvar', 'beslutning') then raise exception 'Ukendt beskedtype'; end if;
  if p_kind = 'beslutning' and t.channel <> 'ekstern' then raise exception 'Beslutninger hører til bygherre-samtaler'; end if;
  if char_length(b) > 8000 then raise exception 'Beskeden er for lang (højst 8000 tegn)'; end if;
  att := private.conv_clean_attach(p_attach, t.company_id, t.id);
  if b = '' and jsonb_array_length(att) = 0 then raise exception 'Skriv en besked'; end if;
  if (select count(*) from public.conv_messages where user_id = u and created_at > now() - interval '10 minutes') >= 60 then raise exception 'For mange beskeder – vent lidt'; end if;
  if t.status = 'afklaret' then
    update public.conv_threads set status = 'open', agreement = null, closed_at = null, closed_by = null where id = t.id;
    perform private.conv_add_message(t.id, u, null, null, 'system', 'Samtalen er genåbnet', '[]'::jsonb, 'app', null, null);
  end if;
  m := private.conv_add_message(t.id, u, null, null, p_kind, b, att, 'app', null, null);
  return m;
end $$;

create or replace function public.conv_mark_read(p_thread uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or not private.conv_can_read(p_thread) then return; end if;
  insert into public.conv_reads (thread_id, user_id, last_read_at) values (p_thread, u, now())
    on conflict (thread_id, user_id) do update set last_read_at = now();
end $$;

create or replace function public.conv_close(p_thread uuid, p_agreement text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); t public.conv_threads; a text := nullif(left(btrim(coalesce(p_agreement, '')), 1000), '');
begin
  select * into t from public.conv_threads where id = p_thread;
  if t.id is null or not private.is_admin() or t.company_id <> private.my_company_id() then raise exception 'Kun admin kan afklare en samtale'; end if;
  if t.status = 'afklaret' then return; end if;
  update public.conv_threads set status = 'afklaret', agreement = a, closed_at = now(), closed_by = u where id = t.id;
  perform private.conv_add_message(t.id, u, null, null, 'aftale', coalesce(a, 'Samtalen er afklaret'), '[]'::jsonb, 'app', null, null);
end $$;

create or replace function public.conv_reopen(p_thread uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); t public.conv_threads;
begin
  select * into t from public.conv_threads where id = p_thread;
  if t.id is null or not private.is_admin() or t.company_id <> private.my_company_id() then raise exception 'Kun admin kan genåbne en samtale'; end if;
  if t.status = 'open' then return; end if;
  update public.conv_threads set status = 'open', agreement = null, closed_at = null, closed_by = null where id = t.id;
  perform private.conv_add_message(t.id, u, null, null, 'system', 'Samtalen er genåbnet', '[]'::jsonb, 'app', null, null);
end $$;

create or replace function public.conv_add_participants(p_thread uuid, p_users uuid[] default '{}', p_emails jsonb default '[]'::jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare t public.conv_threads; n int;
begin
  select * into t from public.conv_threads where id = p_thread;
  if t.id is null or not private.is_admin() or t.company_id <> private.my_company_id() then raise exception 'Kun admin kan tilføje deltagere'; end if;
  n := private.conv_add_parts(t.id, p_users, p_emails, auth.uid());
  if n > 0 then perform private.conv_add_message(t.id, auth.uid(), null, null, 'system', n || (case when n = 1 then ' deltager er tilføjet' else ' deltagere er tilføjet' end), '[]'::jsonb, 'app', null, null); end if;
  return n;
end $$;

create or replace function public.conv_remove_participant(p_participant uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.conv_participants;
begin
  select * into r from public.conv_participants where id = p_participant;
  if r.id is null or not private.is_admin() or r.company_id <> private.my_company_id() then raise exception 'Kun admin kan fjerne deltagere'; end if;
  delete from public.conv_participants where id = r.id;
end $$;

create or replace function public.conv_link(p_thread uuid, p_type text, p_id uuid, p_add boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.conv_threads; u uuid := auth.uid();
begin
  select * into t from public.conv_threads where id = p_thread;
  if t.id is null or private.is_guest() or not private.conv_can_read(t.id) then raise exception 'Ingen adgang'; end if;
  if not private.is_admin() and t.created_by is distinct from u then raise exception 'Kun admin eller samtalens opretter kan ændre koblinger'; end if;
  if p_add then perform private.conv_add_links(t.id, jsonb_build_array(jsonb_build_object('type', p_type, 'id', p_id)));
  else delete from public.conv_links where thread_id = t.id and subject_type = p_type and subject_id = p_id; end if;
end $$;

create or replace function public.conv_set_project(p_thread uuid, p_project uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.conv_threads;
begin
  select * into t from public.conv_threads where id = p_thread;
  if t.id is null or not private.is_admin() or t.company_id <> private.my_company_id() then raise exception 'Kun admin kan sætte projekt'; end if;
  if p_project is not null and not exists (select 1 from public.projects where id = p_project and company_id = t.company_id) then raise exception 'Projektet findes ikke'; end if;
  update public.conv_threads set project_id = p_project where id = t.id;
end $$;

create or replace function public.conv_delete_message(p_message uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.conv_messages;
begin
  select * into m from public.conv_messages where id = p_message;
  if m.id is null or not private.is_admin() or m.company_id <> private.my_company_id() then raise exception 'Kun admin kan slette en besked'; end if;
  update public.conv_messages set body = '', attachments = '[]'::jsonb, deleted_at = now(), deleted_by = auth.uid() where id = m.id;
end $$;

create or replace function public.conv_quarantine_decide(p_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare q public.conv_quarantine; t public.conv_threads;
begin
  select * into q from public.conv_quarantine where id = p_id;
  if q.id is null or not private.is_admin() or q.company_id <> private.my_company_id() or q.status <> 'afventer' then raise exception 'Kan ikke behandles'; end if;
  if not p_accept then update public.conv_quarantine set status = 'afvist' where id = q.id; return; end if;
  select * into t from public.conv_threads where id = q.thread_id;
  insert into public.conv_participants (thread_id, company_id, email, name, added_by) values (t.id, t.company_id, lower(q.from_email), q.from_name, auth.uid())
    on conflict do nothing;
  if t.status = 'afklaret' then update public.conv_threads set status = 'open', agreement = null, closed_at = null, closed_by = null where id = t.id; end if;
  perform private.conv_add_message(t.id, null, q.from_email, q.from_name, 'tekst', q.body, q.attachments, 'mail', q.message_id, null);
  update public.conv_quarantine set status = 'godkendt' where id = q.id;
end $$;

-- ---------- kun serveren (service-nøglen): indgående mail og afsendelseskø ----------
create or replace function public.conv_ingest_mail(p_thread uuid, p_from text, p_name text, p_subject text, p_body text, p_attach jsonb,
    p_resend text, p_message_id text, p_auth_ok boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.conv_threads; f text := lower(btrim(coalesce(p_from, ''))); uid uuid; nm text := nullif(btrim(coalesce(p_name, '')), ''); m uuid; ok boolean := false; q uuid; reason text;
begin
  select * into t from public.conv_threads where id = p_thread;
  if t.id is null or t.channel <> 'ekstern' then return jsonb_build_object('status', 'ignored', 'reason', 'ukendt samtale'); end if;
  if p_resend is not null and (exists (select 1 from public.conv_messages where resend_id = p_resend) or exists (select 1 from public.conv_quarantine where resend_id = p_resend)) then
    return jsonb_build_object('status', 'duplicate');
  end if;
  if not private.conv_valid_email(f) then return jsonb_build_object('status', 'ignored', 'reason', 'ugyldig afsender'); end if;
  -- kendt afsender? (a) bruger-deltager med denne login-mail, (b) e-mail-deltager, (c) virksomhedens admin
  select p.user_id into uid from public.conv_participants p join auth.users au on au.id = p.user_id
   where p.thread_id = t.id and lower(au.email) = f limit 1;
  if uid is not null then ok := true; end if;
  if not ok then select p.name into nm from public.conv_participants p where p.thread_id = t.id and p.email = f limit 1; ok := found; end if;
  if not ok then
    select pr.id into uid from public.profiles pr join auth.users au on au.id = pr.id
     where pr.company_id = t.company_id and pr.role::text = 'admin' and pr.active and lower(au.email) = f limit 1;
    ok := uid is not null;
  end if;
  if ok and not coalesce(p_auth_ok, false) then ok := false; reason := 'afsenderen kunne ikke bekræftes (SPF/DKIM)'; end if;
  if not ok and reason is null then reason := 'ukendt afsender'; end if;
  if not ok then
    insert into public.conv_quarantine (thread_id, company_id, from_email, from_name, subject, body, attachments, resend_id, message_id, reason)
      values (t.id, t.company_id, f, nm, left(p_subject, 300), left(coalesce(p_body, ''), 20000), coalesce(p_attach, '[]'::jsonb), p_resend, p_message_id, reason) returning id into q;
    -- giv admin besked via køen (push)
    insert into public.conv_queue (thread_id, message_id, channel, user_id, name, due_at)
      select t.id, (select id from public.conv_messages where thread_id = t.id order by created_at desc limit 1), 'push', pr.id, pr.full_name, now()
        from public.profiles pr where pr.company_id = t.company_id and pr.role::text = 'admin' and pr.active
         and exists (select 1 from public.conv_messages where thread_id = t.id);
    return jsonb_build_object('status', 'quarantined', 'id', q, 'reason', reason);
  end if;
  if t.status = 'afklaret' then
    update public.conv_threads set status = 'open', agreement = null, closed_at = null, closed_by = null where id = t.id;
    perform private.conv_add_message(t.id, null, null, 'UniSjak', 'system', 'Samtalen er genåbnet', '[]'::jsonb, 'mail', null, null);
  end if;
  if uid is not null and nm is null then select full_name into nm from public.profiles where id = uid; end if;
  m := private.conv_add_message(t.id, uid, f, coalesce(nm, f), 'tekst', left(coalesce(p_body, ''), 20000), coalesce(p_attach, '[]'::jsonb), 'mail', p_message_id, p_resend);
  return jsonb_build_object('status', 'posted', 'message_id', m);
end $$;

create or replace function public.conv_claim(p_limit int default 50) returns setof public.conv_queue
language plpgsql security definer set search_path = '' as $$
begin
  update public.conv_queue q set skipped = true
   where q.sent_at is null and not q.skipped and q.channel = 'mail' and q.user_id is not null and q.due_at <= now()
     and exists (select 1 from public.conv_reads r join public.conv_messages m on m.id = q.message_id
                  where r.thread_id = q.thread_id and r.user_id = q.user_id and r.last_read_at >= m.created_at);
  return query
    with u as (
      update public.conv_queue q set claimed_at = now(), attempts = q.attempts + 1
       where q.id in (select id from public.conv_queue
                       where sent_at is null and not skipped and due_at <= now() and attempts < 5
                         and (claimed_at is null or claimed_at < now() - interval '5 minutes')
                       order by due_at limit greatest(1, least(p_limit, 200)) for update skip locked)
      returning q.*)
    select * from u;
end $$;

create or replace function public.conv_done(p_id uuid, p_error text default null) returns void
language sql security definer set search_path = '' as $$
  update public.conv_queue set sent_at = case when p_error is null then now() else sent_at end,
         error = left(p_error, 300), skipped = (p_error is not null and attempts >= 5)
   where id = p_id
$$;

create or replace function public.conv_queue_detail(p_ids uuid[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', q.id, 'channel', q.channel, 'user_id', q.user_id, 'name', q.name, 'thread_id', q.thread_id, 'message_id', q.message_id,
    'email', coalesce(q.email, au.email), 'is_guest', coalesce(pr.role::text = 'gaest', false),
    'subject', t.subject, 'thread_channel', t.channel, 'company', c.name, 'project', pj.name, 'company_id', t.company_id,
    'sender', coalesce(m.from_name, 'UniSjak'), 'sender_email', m.from_email, 'kind', m.kind, 'body', m.body, 'attachments', m.attachments,
    'via', m.via, 'deleted', m.deleted_at is not null, 'created_at', m.created_at
  )), '[]'::jsonb)
  from public.conv_queue q
  join public.conv_messages m on m.id = q.message_id
  join public.conv_threads t on t.id = q.thread_id
  join public.companies c on c.id = t.company_id
  left join public.projects pj on pj.id = t.project_id
  left join public.profiles pr on pr.id = q.user_id
  left join auth.users au on au.id = q.user_id
  where q.id = any(p_ids)
$$;

-- RPC-rettigheder
revoke all on function public.conv_open(text, text, uuid, text, uuid[], jsonb, text, jsonb, jsonb), public.conv_post(uuid, text, text, jsonb), public.conv_mark_read(uuid),
  public.conv_close(uuid, text), public.conv_reopen(uuid), public.conv_add_participants(uuid, uuid[], jsonb), public.conv_remove_participant(uuid),
  public.conv_link(uuid, text, uuid, boolean), public.conv_set_project(uuid, uuid), public.conv_delete_message(uuid), public.conv_quarantine_decide(uuid, boolean),
  public.conv_ingest_mail(uuid, text, text, text, text, jsonb, text, text, boolean), public.conv_claim(int), public.conv_done(uuid, text), public.conv_queue_detail(uuid[])
  from public, anon, authenticated;
grant execute on function public.conv_open(text, text, uuid, text, uuid[], jsonb, text, jsonb, jsonb), public.conv_post(uuid, text, text, jsonb), public.conv_mark_read(uuid),
  public.conv_close(uuid, text), public.conv_reopen(uuid), public.conv_add_participants(uuid, uuid[], jsonb), public.conv_remove_participant(uuid),
  public.conv_link(uuid, text, uuid, boolean), public.conv_set_project(uuid, uuid), public.conv_delete_message(uuid), public.conv_quarantine_decide(uuid, boolean) to authenticated;
grant execute on function public.conv_ingest_mail(uuid, text, text, text, text, jsonb, text, text, boolean), public.conv_claim(int), public.conv_done(uuid, text), public.conv_queue_detail(uuid[]) to service_role;

-- ---------- lager til bilag ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('conv-files', 'conv-files', false, 10485760, array['image/jpeg','image/png','image/webp','image/gif','application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/plain'])
on conflict (id) do nothing;

drop policy if exists conv_files_select on storage.objects;
create policy conv_files_select on storage.objects for select to authenticated using (bucket_id = 'conv-files' and private.conv_path_ok(name));
drop policy if exists conv_files_insert on storage.objects;
create policy conv_files_insert on storage.objects for insert to authenticated with check (bucket_id = 'conv-files' and private.conv_path_ok(name));
drop policy if exists conv_files_delete on storage.objects;
create policy conv_files_delete on storage.objects for delete to authenticated using (bucket_id = 'conv-files' and private.conv_path_ok(name) and (select private.is_admin()));

-- realtime
do $$ begin
  begin alter publication supabase_realtime add table public.conv_threads; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.conv_messages; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.conv_reads; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.conv_quarantine; exception when duplicate_object then null; end;
end $$;
