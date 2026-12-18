-- Vejesedler: chaufføren fotograferer vejesedlen → AI læser nettovægten → gemmes som ét læs med ton og foto.
-- Hører til lastbilens ejer (vognmanden). Kobles på lastbil + sag + dato (ikke på stop-id, da ruten kan gemmes om).

create table if not exists public.wh_tickets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,      -- lastbilens ejer
  resource_id uuid not null references public.plan_resources(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  work_date date not null,
  tons numeric(9, 3) check (tons is null or (tons >= 0 and tons < 100)),
  ticket_no text check (ticket_no is null or char_length(ticket_no) <= 40),
  material text check (material is null or char_length(material) <= 60),
  site text check (site is null or char_length(site) <= 120),
  photo_path text check (photo_path is null or char_length(photo_path) <= 300),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists wh_tickets_day on public.wh_tickets (resource_id, work_date);
create index if not exists wh_tickets_proj on public.wh_tickets (project_id, work_date);
alter table public.wh_tickets enable row level security;
drop policy if exists wh_tickets_read on public.wh_tickets;
create policy wh_tickets_read on public.wh_tickets for select to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.wh_mgr()) or (select private.is_manager()) or created_by = (select auth.uid())
    or exists (select 1 from public.plan_resources r where r.id = wh_tickets.resource_id and r.driver_id = (select auth.uid()))));
revoke all on public.wh_tickets from anon;
grant select on public.wh_tickets to authenticated;   -- ændringer kun via funktionerne herunder

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'wh_tickets') then
    alter publication supabase_realtime add table public.wh_tickets;
  end if;
end $$;
alter table public.wh_tickets replica identity full;

-- privat mappe til fotos: <firma>/<lastbil>/<dato>/<fil>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('weigh-tickets', 'weigh-tickets', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists weigh_tickets_ins on storage.objects;
create policy weigh_tickets_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'weigh-tickets' and (storage.foldername(name))[1] = (select private.my_company_id())::text);
drop policy if exists weigh_tickets_sel on storage.objects;
create policy weigh_tickets_sel on storage.objects for select to authenticated
  using (bucket_id = 'weigh-tickets' and (storage.foldername(name))[1] = (select private.my_company_id())::text
    and (owner = (select auth.uid()) or (select private.wh_mgr()) or (select private.is_manager())));

create or replace function private.wh_can_load(st public.wh_stops) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(st.user_id = auth.uid()
    or exists (select 1 from public.plan_resources r where r.id = st.resource_id and r.driver_id = auth.uid())
    or ((select private.wh_mgr()) and (st.company_id = (select private.my_company_id())
        or exists (select 1 from public.plan_resources r where r.id = st.resource_id and r.company_id = (select private.my_company_id())))), false)
$$;
revoke all on function private.wh_can_load(public.wh_stops) from public, anon;

-- én vejeseddel = ét kørt læs (+ ton og foto)
create or replace function public.wh_ticket_add(p_stop uuid, p_tons numeric, p_ticket_no text, p_material text, p_site text, p_photo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare st public.wh_stops; rco uuid; tid uuid; n integer;
begin
  select * into st from public.wh_stops where id = p_stop;
  if not found or st.resource_id is null then raise exception 'Turen findes ikke'; end if;
  if not private.wh_can_load(st) then raise exception 'Du kan ikke registrere læs på denne tur'; end if;
  select company_id into rco from public.plan_resources where id = st.resource_id;
  if p_photo is not null and split_part(p_photo, '/', 1) <> rco::text then raise exception 'Ugyldigt foto'; end if;
  insert into public.wh_tickets (company_id, resource_id, project_id, work_date, tons, ticket_no, material, site, photo_path)
    values (rco, st.resource_id, st.project_id, st.work_date, case when p_tons is null or p_tons < 0 or p_tons >= 100 then null else round(p_tons, 3) end,
      nullif(left(trim(coalesce(p_ticket_no, '')), 40), ''), nullif(left(trim(coalesce(p_material, st.material, '')), 60), ''), nullif(left(trim(coalesce(p_site, st.load_from, '')), 120), ''), nullif(p_photo, ''))
    returning id into tid;
  update public.wh_stops set loads_done = least(999, loads_done + 1) where id = p_stop returning loads_done into n;
  return jsonb_build_object('id', tid, 'loads_done', n);
end $$;
revoke all on function public.wh_ticket_add(uuid, numeric, text, text, text, text) from public, anon;
grant execute on function public.wh_ticket_add(uuid, numeric, text, text, text, text) to authenticated;

-- fortryd en vejeseddel (den der lavede den samme dag, eller en leder)
create or replace function public.wh_ticket_del(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare t public.wh_tickets;
begin
  select * into t from public.wh_tickets where id = p_id;
  if not found then return; end if;
  if not coalesce(t.company_id = (select private.my_company_id()) and ((select private.wh_mgr()) or (t.created_by = auth.uid() and t.created_at > now() - interval '18 hours')), false) then
    raise exception 'Du kan ikke slette denne vejeseddel';
  end if;
  delete from public.wh_tickets where id = p_id;
  update public.wh_stops set loads_done = greatest(0, loads_done - 1)
    where id = (select id from public.wh_stops where resource_id = t.resource_id and project_id = t.project_id and work_date = t.work_date order by seq limit 1);
end $$;
revoke all on function public.wh_ticket_del(uuid) from public, anon;
grant execute on function public.wh_ticket_del(uuid) to authenticated;
