-- Forbindelse mellem to virksomheders sager (bygherre <-> entreprenør) + selektiv deling af punkter
alter table public.project_invites add column if not exists kind text not null default 'share';
alter table public.project_invites add column if not exists link_role text;

create table if not exists public.sag_links (
  id uuid primary key default gen_random_uuid(),
  project_a uuid not null references public.projects(id) on delete cascade,
  company_a uuid not null references public.companies(id) on delete cascade,
  role_a text not null check (role_a in ('bygherre','entreprenor')),
  project_b uuid not null references public.projects(id) on delete cascade,
  company_b uuid not null references public.companies(id) on delete cascade,
  role_b text not null check (role_b in ('bygherre','entreprenor')),
  status text not null default 'active' check (status in ('active','ended')),
  created_by uuid, created_at timestamptz not null default now(), ended_at timestamptz,
  check (role_a <> role_b), check (company_a <> company_b), unique (project_a, project_b)
);
alter table public.sag_links enable row level security;
create policy sag_links_select on public.sag_links for select using (company_a = (select private.my_company_id()) or company_b = (select private.my_company_id()));

create table if not exists public.photo_shares (
  photo_id uuid primary key references public.photo_entries(id) on delete cascade,
  link_id uuid not null references public.sag_links(id) on delete cascade,
  from_company uuid not null, to_company uuid not null,
  shared_by uuid, shared_at timestamptz not null default now(),
  state text not null default 'delt' check (state in ('delt','rettet','godkendt','afvist')),
  state_by uuid, state_at timestamptz, state_note text
);
alter table public.photo_shares enable row level security;
create policy photo_shares_select on public.photo_shares for select using (from_company = (select private.my_company_id()) or to_company = (select private.my_company_id()));

create table if not exists public.link_comments (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photo_entries(id) on delete cascade,
  company_id uuid not null, user_id uuid, author text, body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.link_comments enable row level security;
create policy link_comments_select on public.link_comments for select using (exists (select 1 from public.photo_shares s where s.photo_id = link_comments.photo_id and (s.from_company = (select private.my_company_id()) or s.to_company = (select private.my_company_id()))));

-- hjælpere
create or replace function private.link_my_role(p_link uuid) returns text language sql stable security definer set search_path = '' as $$
  select case when l.company_a = private.my_company_id() then l.role_a when l.company_b = private.my_company_id() then l.role_b end from public.sag_links l where l.id = p_link $$;
create or replace function private.link_share_ok(p_link uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select case private.link_my_role(p_link)
      when 'bygherre' then pr.role::text <> 'gaest'
      when 'entreprenor' then pr.role::text not in ('svend','loen','gaest') end
    from public.profiles pr where pr.id = auth.uid() and pr.active and pr.company_id = private.my_company_id()), false) $$;
create or replace function private.link_path_ok(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.photo_shares s join public.photo_entries p on p.id = s.photo_id
    where s.to_company = private.my_company_id() and (p_name = p.image_path or p_name = any(p.image_paths) or p_name = any(p.done_paths))) $$;
revoke all on function private.link_my_role(uuid), private.link_share_ok(uuid), private.link_path_ok(text) from public, anon;
grant execute on function private.link_my_role(uuid), private.link_share_ok(uuid), private.link_path_ok(text) to authenticated;
create policy project_photos_link_select on storage.objects for select to authenticated using (bucket_id = 'project-photos' and private.link_path_ok(name));

-- kode til deling af sag og kode til forbindelse må ikke blandes
create or replace function public.accept_project_invite(p_code text, p_users uuid[]) returns uuid language plpgsql security definer set search_path = 'public' as $$
declare inv project_invites; me uuid := private.my_company_id(); u uuid;
begin
  if me is null or not private.is_admin() then raise exception 'Kun admin kan deltage'; end if;
  select * into inv from project_invites where code_hash = encode(sha256(convert_to(upper(trim(p_code)),'utf8')),'hex') and used_at is null and expires_at > now() and kind = 'share' for update;
  if not found then raise exception 'Koden er ugyldig eller udløbet'; end if;
  if inv.owner_company_id = me then raise exception 'Du kan ikke deltage i din egen sag'; end if;
  insert into project_companies(project_id, company_id, owner_company_id, created_by) values (inv.project_id, me, inv.owner_company_id, auth.uid())
    on conflict (project_id, company_id) do update set status = 'active';
  update project_invites set used_at = now(), used_by_company = me where id = inv.id;
  delete from project_participants where project_id = inv.project_id and company_id = me;
  foreach u in array coalesce(p_users, '{}') loop
    if exists (select 1 from profiles where id = u and company_id = me and active and role::text <> 'gaest') then
      insert into project_participants(project_id, company_id, user_id, added_by) values (inv.project_id, me, u, auth.uid()) on conflict do nothing;
    end if;
  end loop;
  return inv.project_id;
end $$;

create or replace function public.create_link_invite(p_project uuid, p_my_role text) returns text language plpgsql security definer set search_path = 'public','extensions' as $$
declare code text; own uuid := private.my_company_id();
begin
  if p_my_role not in ('bygherre','entreprenor') then raise exception 'Ugyldig rolle'; end if;
  if own is null or not private.manages_chef(p_project) then raise exception 'Kun admin eller sagens projektchef kan invitere'; end if;
  if not exists (select 1 from projects where id = p_project and company_id = own and status = 'aktiv') then raise exception 'Sagen findes ikke'; end if;
  code := upper(substr(encode(gen_random_bytes(8),'hex'),1,12));
  insert into project_invites(code_hash, project_id, owner_company_id, created_by, expires_at, kind, link_role)
    values (encode(sha256(convert_to(code,'utf8')),'hex'), p_project, own, auth.uid(), now() + interval '7 days', 'link', p_my_role);
  return code;
end $$;

create or replace function public.preview_link_invite(p_code text) returns jsonb language plpgsql stable security definer set search_path = 'public' as $$
declare inv project_invites;
begin
  if private.my_company_id() is null then raise exception 'Log ind'; end if;
  select * into inv from project_invites where code_hash = encode(sha256(convert_to(upper(trim(p_code)),'utf8')),'hex') and used_at is null and expires_at > now() and kind = 'link';
  if not found then raise exception 'Koden er ugyldig eller udløbet'; end if;
  return jsonb_build_object('company', (select name from companies where id = inv.owner_company_id), 'project', (select name from projects where id = inv.project_id),
    'their_role', inv.link_role, 'my_role', case inv.link_role when 'bygherre' then 'entreprenor' else 'bygherre' end);
end $$;

create or replace function public.accept_link_invite(p_code text, p_project uuid) returns uuid language plpgsql security definer set search_path = 'public' as $$
declare inv project_invites; me uuid := private.my_company_id(); lid uuid; mine text;
begin
  if me is null or not private.is_admin() then raise exception 'Kun admin kan oprette forbindelsen'; end if;
  select * into inv from project_invites where code_hash = encode(sha256(convert_to(upper(trim(p_code)),'utf8')),'hex') and used_at is null and expires_at > now() and kind = 'link' for update;
  if not found then raise exception 'Koden er ugyldig eller udløbet'; end if;
  if inv.owner_company_id = me then raise exception 'Du kan ikke forbinde til din egen sag'; end if;
  if not exists (select 1 from projects where id = p_project and company_id = me and status = 'aktiv') then raise exception 'Vælg en af jeres egne sager'; end if;
  mine := case inv.link_role when 'bygherre' then 'entreprenor' else 'bygherre' end;
  insert into sag_links(project_a, company_a, role_a, project_b, company_b, role_b, created_by) values (inv.project_id, inv.owner_company_id, inv.link_role, p_project, me, mine, auth.uid())
    on conflict (project_a, project_b) do update set status = 'active', ended_at = null returning id into lid;
  update project_invites set used_at = now(), used_by_company = me where id = inv.id;
  return lid;
end $$;

create or replace function public.link_list() returns jsonb language sql stable security definer set search_path = 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'status', l.status,
      'my_project', case when l.company_a = private.my_company_id() then l.project_a else l.project_b end,
      'my_role', case when l.company_a = private.my_company_id() then l.role_a else l.role_b end,
      'other_company', (select name from companies where id = case when l.company_a = private.my_company_id() then l.company_b else l.company_a end),
      'other_project', (select name from projects where id = case when l.company_a = private.my_company_id() then l.project_b else l.project_a end),
      'can_share', private.link_share_ok(l.id)) order by l.created_at), '[]'::jsonb)
  from sag_links l where l.company_a = private.my_company_id() or l.company_b = private.my_company_id() $$;

create or replace function public.link_share(p_photo uuid, p_link uuid) returns void language plpgsql security definer set search_path = 'public' as $$
declare l sag_links; me uuid := private.my_company_id(); ph photo_entries; mine uuid;
begin
  select * into l from sag_links where id = p_link and status = 'active';
  if not found or (l.company_a <> me and l.company_b <> me) then raise exception 'Forbindelsen findes ikke'; end if;
  if not private.link_share_ok(p_link) then raise exception 'Du har ikke ret til at dele'; end if;
  mine := case when l.company_a = me then l.project_a else l.project_b end;
  select * into ph from photo_entries where id = p_photo;
  if not found or ph.company_id <> me or ph.project_id <> mine or ph.kind <> 'ks' then raise exception 'Punktet kan ikke deles her'; end if;
  insert into photo_shares(photo_id, link_id, from_company, to_company, shared_by) values (p_photo, p_link, me, case when l.company_a = me then l.company_b else l.company_a end, auth.uid())
    on conflict (photo_id) do nothing;
end $$;

create or replace function public.link_unshare(p_photo uuid) returns void language plpgsql security definer set search_path = 'public' as $$
begin
  delete from photo_shares s using sag_links l where s.photo_id = p_photo and s.from_company = private.my_company_id() and s.state = 'delt' and l.id = s.link_id and l.status = 'active' and private.link_share_ok(s.link_id);
  if not found then raise exception 'Kan ikke fortrydes: den anden part har allerede reageret'; end if;
end $$;

create or replace function public.link_set_state(p_photo uuid, p_state text, p_note text default null) returns void language plpgsql security definer set search_path = 'public' as $$
declare s photo_shares; role text;
begin
  select * into s from photo_shares where photo_id = p_photo for update;
  if not found or not exists (select 1 from sag_links where id = s.link_id and status = 'active') then raise exception 'Punktet er ikke delt'; end if;
  if not private.link_share_ok(s.link_id) then raise exception 'Du har ikke ret til at ændre status'; end if;
  role := private.link_my_role(s.link_id);
  if p_state = 'rettet' and role = 'entreprenor' and s.state in ('delt','afvist') then null;
  elsif p_state in ('godkendt','afvist') and role = 'bygherre' and s.state = 'rettet' then null;
  else raise exception 'Ugyldig statusændring'; end if;
  update photo_shares set state = p_state, state_by = auth.uid(), state_at = now(), state_note = nullif(trim(coalesce(p_note,'')),'') where photo_id = p_photo;
end $$;

create or replace function public.link_comment(p_photo uuid, p_body text) returns void language plpgsql security definer set search_path = 'public' as $$
declare me uuid := private.my_company_id();
begin
  if not exists (select 1 from photo_shares s where s.photo_id = p_photo and (s.from_company = me or s.to_company = me)) then raise exception 'Punktet er ikke delt'; end if;
  insert into link_comments(photo_id, company_id, user_id, author, body) values (p_photo, me, auth.uid(), (select full_name from profiles where id = auth.uid()), trim(p_body));
end $$;

create or replace function public.link_shared_points() returns jsonb language sql stable security definer set search_path = 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'photo', jsonb_build_object('id', p.id, 'project_id', p.project_id, 'note', p.note, 'title', p.title, 'category', p.category, 'safety_level', p.safety_level, 'safety_no', p.safety_no, 'dev_no', p.dev_no,
      'due_date', p.due_date, 'created_at', p.created_at, 'image_path', p.image_path, 'image_paths', p.image_paths, 'done_paths', p.done_paths, 'location', p.location, 'address', p.address,
      'safety_closed_at', p.safety_closed_at, 'dev_closed_at', p.dev_closed_at),
    'link_id', s.link_id, 'mine', s.from_company = private.my_company_id(), 'from_company', (select name from companies where id = s.from_company),
    'from_project', (select name from projects where id = p.project_id), 'state', s.state, 'state_at', s.state_at, 'state_note', s.state_note, 'shared_at', s.shared_at,
    'ended', l.status = 'ended',
    'comments', coalesce((select jsonb_agg(jsonb_build_object('author', c.author, 'mine', c.company_id = private.my_company_id(), 'body', c.body, 'at', c.created_at) order by c.created_at) from link_comments c where c.photo_id = p.id), '[]'::jsonb)
  ) order by s.shared_at desc), '[]'::jsonb)
  from photo_shares s join photo_entries p on p.id = s.photo_id join sag_links l on l.id = s.link_id
  where s.from_company = private.my_company_id() or s.to_company = private.my_company_id() $$;

create or replace function public.link_end(p_link uuid) returns void language plpgsql security definer set search_path = 'public' as $$
begin
  if not private.is_admin() then raise exception 'Kun admin kan afbryde'; end if;
  update sag_links set status = 'ended', ended_at = now() where id = p_link and (company_a = private.my_company_id() or company_b = private.my_company_id()) and status = 'active';
end $$;

do $$ declare f text; begin
  foreach f in array array['create_link_invite(uuid,text)','preview_link_invite(text)','accept_link_invite(text,uuid)','link_list()','link_share(uuid,uuid)','link_unshare(uuid)','link_set_state(uuid,text,text)','link_comment(uuid,text)','link_shared_points()','link_end(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop; end $$;
