-- Vognmand pro: kørselsordrer (kunde → vognmand → ture), digital følgeseddel med underskrift,
-- service/syn og forbrug på lastbilerne (CO2), og en mailadresse pr. firma til fartskriverfiler.

-- ---------- lastbiler: service, syn og forbrug ----------
alter table public.plan_resources add column if not exists syn_date date;
alter table public.plan_resources add column if not exists service_date date;
alter table public.plan_resources add column if not exists service_note text check (service_note is null or char_length(service_note) <= 200);
alter table public.plan_resources add column if not exists fuel_l100 numeric(5, 1) check (fuel_l100 is null or (fuel_l100 > 0 and fuel_l100 < 200));

-- ---------- fartskriver på mail: fart-<token>@svar.unisjak.dk ----------
alter table public.companies add column if not exists tacho_token uuid not null default gen_random_uuid();
create unique index if not exists companies_tacho_token on public.companies (tacho_token);

-- ---------- kørselsordrer ----------
create table if not exists public.haul_orders (
  id uuid primary key default gen_random_uuid(),
  order_no integer,
  orderer_company_id uuid not null references public.companies(id) on delete cascade,
  hauler_company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  work_date date not null,
  t_from time,
  material text check (material is null or char_length(material) <= 60),
  load_from text check (load_from is null or char_length(load_from) <= 120),
  qty numeric(9, 2) check (qty is null or (qty > 0 and qty < 100000)),
  unit text not null default 'laes' check (unit in ('laes', 'ton', 'time')),
  trucks smallint not null default 1 check (trucks between 1 and 50),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'ny' check (status in ('ny', 'accepteret', 'planlagt', 'afvist', 'udfoert', 'annulleret')),
  status_note text check (status_note is null or char_length(status_note) <= 200),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists haul_orders_hauler on public.haul_orders (hauler_company_id, work_date);
create index if not exists haul_orders_orderer on public.haul_orders (orderer_company_id, work_date);
alter table public.haul_orders enable row level security;
drop policy if exists haul_orders_read on public.haul_orders;
create policy haul_orders_read on public.haul_orders for select to authenticated
  using (((select private.my_company_id()) in (orderer_company_id, hauler_company_id)) and ((select private.wh_mgr()) or (select private.is_manager())));
revoke all on public.haul_orders from anon;
grant select on public.haul_orders to authenticated;   -- ændringer kun via funktionerne
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'haul_orders') then
    alter publication supabase_realtime add table public.haul_orders;
  end if;
end $$;
alter table public.haul_orders replica identity full;

-- må mit firma bestille på sagen? (ejer eller aktiv part på delt sag)
create or replace function private.haul_on_project(p_project uuid, p_company uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.projects p where p.id = p_project and p.company_id = p_company)
      or exists (select 1 from public.project_companies pc where pc.project_id = p_project and pc.company_id = p_company and pc.status = 'active')
$$;
revoke all on function private.haul_on_project(uuid, uuid) from public, anon;

-- vognmænd man kan bestille hos på en sag: eget firma (hvis vognmand) + vognmænd på sagen
create or replace function public.haul_partners(p_project uuid)
returns table (company_id uuid, name text) language sql stable security definer set search_path = '' as $$
  select c.id, c.name from public.companies c
  where (select private.wh_mgr()) and private.haul_on_project(p_project, (select private.my_company_id()))
    and coalesce((c.modules->>'vognmand')::boolean, false)
    and (c.id = (select private.my_company_id()) or private.haul_on_project(p_project, c.id))
  order by (c.id = (select private.my_company_id())) desc, c.name
$$;
revoke all on function public.haul_partners(uuid) from public, anon;
grant execute on function public.haul_partners(uuid) to authenticated;

create or replace function public.haul_order_create(p_project uuid, p_hauler uuid, p_date date, p_t_from time, p_material text, p_load_from text,
  p_qty numeric, p_unit text, p_trucks integer, p_note text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare cid uuid := (select private.my_company_id()); oid uuid; n integer;
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere kan bestille kørsel'; end if;
  if p_date is null or p_date < current_date - 1 then raise exception 'Vælg en dato'; end if;
  if not private.haul_on_project(p_project, cid) then raise exception 'Du er ikke på sagen'; end if;
  if not exists (select 1 from public.companies c where c.id = p_hauler and coalesce((c.modules->>'vognmand')::boolean, false)) then raise exception 'Firmaet tager ikke imod kørselsordrer'; end if;
  if p_hauler <> cid and not private.haul_on_project(p_project, p_hauler) then raise exception 'Vognmanden er ikke på sagen'; end if;
  select coalesce(max(order_no), 0) + 1 into n from public.haul_orders where hauler_company_id = p_hauler;
  insert into public.haul_orders (order_no, orderer_company_id, hauler_company_id, project_id, work_date, t_from, material, load_from, qty, unit, trucks, note, status)
  values (n, cid, p_hauler, p_project, p_date, p_t_from, nullif(left(trim(coalesce(p_material, '')), 60), ''), nullif(left(trim(coalesce(p_load_from, '')), 120), ''),
    case when p_qty > 0 and p_qty < 100000 then p_qty end, case when p_unit in ('laes', 'ton', 'time') then p_unit else 'laes' end,
    least(50, greatest(1, coalesce(p_trucks, 1))), nullif(left(trim(coalesce(p_note, '')), 500), ''), case when p_hauler = cid then 'accepteret' else 'ny' end)
  returning id into oid;
  return oid;
end $$;
revoke all on function public.haul_order_create(uuid, uuid, date, time, text, text, numeric, text, integer, text) from public, anon;
grant execute on function public.haul_order_create(uuid, uuid, date, time, text, text, numeric, text, integer, text) to authenticated;

-- status: vognmanden accepterer/afviser/planlægger/udfører; bestilleren kan annullere
create or replace function public.haul_order_status(p_id uuid, p_status text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.haul_orders; cid uuid := (select private.my_company_id());
begin
  select * into o from public.haul_orders where id = p_id;
  if not found then raise exception 'Ordren findes ikke'; end if;
  if not (select private.wh_mgr()) then raise exception 'Kun ledere'; end if;
  if p_status = 'annulleret' then
    if cid <> o.orderer_company_id and cid <> o.hauler_company_id then raise exception 'Ikke din ordre'; end if;
  elsif p_status in ('accepteret', 'afvist', 'planlagt', 'udfoert', 'ny') then
    if cid <> o.hauler_company_id then raise exception 'Kun vognmanden kan ændre status'; end if;
  else raise exception 'Ukendt status'; end if;
  update public.haul_orders set status = p_status, status_note = nullif(left(trim(coalesce(p_note, '')), 200), ''), updated_at = now() where id = p_id;
end $$;
revoke all on function public.haul_order_status(uuid, text, text) from public, anon;
grant execute on function public.haul_order_status(uuid, text, text) to authenticated;

-- liste med navne og fremdrift (kørte læs og ton på ordren)
create or replace function public.haul_orders_list(p_from date, p_to date)
returns table (id uuid, order_no integer, orderer_company_id uuid, orderer_name text, hauler_company_id uuid, hauler_name text, project_id uuid, project_name text, project_address text,
  work_date date, t_from time, material text, load_from text, qty numeric, unit text, trucks smallint, note text, status text, status_note text, created_at timestamptz,
  loads_done integer, tons numeric, trucks_planned integer)
language sql stable security definer set search_path = '' as $$
  select o.id, o.order_no, o.orderer_company_id, oc.name, o.hauler_company_id, hc.name, o.project_id, p.name, p.address,
    o.work_date, o.t_from, o.material, o.load_from, o.qty, o.unit, o.trucks, o.note, o.status, o.status_note, o.created_at,
    coalesce((select sum(s.loads_done) from public.wh_stops s where s.order_id = o.id), 0)::int,
    coalesce((select sum(t.tons) from public.wh_tickets t join public.wh_stops s on s.resource_id = t.resource_id and s.project_id = t.project_id and s.work_date = t.work_date where s.order_id = o.id), 0),
    (select count(distinct s.resource_id) from public.wh_stops s where s.order_id = o.id)::int
  from public.haul_orders o join public.companies oc on oc.id = o.orderer_company_id join public.companies hc on hc.id = o.hauler_company_id join public.projects p on p.id = o.project_id
  where (select private.my_company_id()) in (o.orderer_company_id, o.hauler_company_id) and ((select private.wh_mgr()) or (select private.is_manager()))
    and o.work_date between p_from and p_to
  order by o.work_date, o.t_from nulls last, o.created_at
$$;
revoke all on function public.haul_orders_list(date, date) from public, anon;
grant execute on function public.haul_orders_list(date, date) to authenticated;

-- ture kan knyttes til en ordre
alter table public.wh_stops add column if not exists order_id uuid references public.haul_orders(id) on delete set null;
create index if not exists wh_stops_order on public.wh_stops (order_id);
create or replace function private.wh_stop_ins(p_user uuid, p_res uuid, p_date date, i integer, s jsonb, pco uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare tf time := nullif(s->>'t_from', '')::time; tt time := nullif(s->>'t_to', '')::time; u text := nullif(s->>'unit', ''); oid uuid := nullif(s->>'order_id', '')::uuid;
begin
  if tf is not null and tt is not null and tt <= tf then tt := null; end if;
  if u is not null and u not in ('time', 'laes', 'ton') then u := null; end if;
  if oid is not null and not exists (select 1 from public.haul_orders o where o.id = oid and o.hauler_company_id = (select private.my_company_id())) then oid := null; end if;
  insert into public.wh_stops (company_id, project_id, user_id, resource_id, work_date, seq, t_from, t_to, note, load_from, material, loads_plan, loads_done, unit, tons, wait_min, order_id, created_by)
  values (pco, (s->>'project_id')::uuid, p_user, p_res, p_date, i, tf, tt,
    nullif(left(trim(coalesce(s->>'note', '')), 200), ''), nullif(left(trim(coalesce(s->>'load_from', '')), 120), ''), nullif(left(trim(coalesce(s->>'material', '')), 60), ''),
    least(999, greatest(0, nullif(s->>'loads_plan', '')::int)), least(999, greatest(0, coalesce(nullif(s->>'loads_done', '')::int, 0))), u,
    greatest(0, nullif(replace(s->>'tons', ',', '.'), '')::numeric), least(1440, greatest(0, coalesce(nullif(s->>'wait_min', '')::int, 0))), oid, auth.uid());
end $$;
revoke all on function private.wh_stop_ins(uuid, uuid, date, integer, jsonb, uuid) from public, anon;

-- ---------- digital følgeseddel ----------
create table if not exists public.haul_receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_no integer,
  company_id uuid not null references public.companies(id) on delete cascade,          -- vognmanden
  project_company_id uuid references public.companies(id) on delete set null,         -- sagens ejer (kunden ser følgesedlen)
  project_id uuid not null references public.projects(id) on delete cascade,
  resource_id uuid references public.plan_resources(id) on delete set null,
  order_id uuid references public.haul_orders(id) on delete set null,
  work_date date not null,
  material text, load_from text, loads integer, tons numeric(10, 3),
  receiver_name text not null check (char_length(receiver_name) between 1 and 80),
  signature_path text check (signature_path is null or char_length(signature_path) <= 300),
  note text check (note is null or char_length(note) <= 300),
  lat double precision, lng double precision,
  driver_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists haul_receipts_co on public.haul_receipts (company_id, work_date);
create index if not exists haul_receipts_pco on public.haul_receipts (project_company_id, work_date);
alter table public.haul_receipts enable row level security;
drop policy if exists haul_receipts_read on public.haul_receipts;
create policy haul_receipts_read on public.haul_receipts for select to authenticated
  using (driver_id = (select auth.uid())
    or ((select private.my_company_id()) in (company_id, project_company_id) and ((select private.wh_mgr()) or (select private.is_manager()))));
revoke all on public.haul_receipts from anon;
grant select on public.haul_receipts to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('haul-receipts', 'haul-receipts', false, 1048576, array['image/png'])
on conflict (id) do nothing;
drop policy if exists haul_receipts_ins on storage.objects;
create policy haul_receipts_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'haul-receipts' and (storage.foldername(name))[1] = (select private.my_company_id())::text);
drop policy if exists haul_receipts_sel on storage.objects;
create policy haul_receipts_sel on storage.objects for select to authenticated
  using (bucket_id = 'haul-receipts' and exists (select 1 from public.haul_receipts r where r.signature_path = storage.objects.name
    and (r.driver_id = (select auth.uid()) or ((select private.my_company_id()) in (r.company_id, r.project_company_id) and ((select private.wh_mgr()) or (select private.is_manager()))))));

create or replace function public.haul_receipt_add(p_stop uuid, p_name text, p_sig text, p_note text, p_lat double precision, p_lng double precision)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare st public.wh_stops; rco uuid; n integer; rid uuid; tn numeric;
begin
  select * into st from public.wh_stops where id = p_stop;
  if not found or st.resource_id is null then raise exception 'Turen findes ikke'; end if;
  if not private.wh_can_load(st) then raise exception 'Du kan ikke kvittere på denne tur'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Skriv modtagerens navn'; end if;
  select company_id into rco from public.plan_resources where id = st.resource_id;
  if p_sig is not null and split_part(p_sig, '/', 1) <> rco::text then raise exception 'Ugyldig underskrift'; end if;
  select coalesce(sum(t.tons), 0) into tn from public.wh_tickets t where t.resource_id = st.resource_id and t.project_id = st.project_id and t.work_date = st.work_date;
  select coalesce(max(receipt_no), 0) + 1 into n from public.haul_receipts where company_id = rco;
  insert into public.haul_receipts (receipt_no, company_id, project_company_id, project_id, resource_id, order_id, work_date, material, load_from, loads, tons, receiver_name, signature_path, note, lat, lng)
  values (n, rco, st.company_id, st.project_id, st.resource_id, st.order_id, st.work_date, st.material, st.load_from, st.loads_done, nullif(tn, 0),
    left(trim(p_name), 80), nullif(p_sig, ''), nullif(left(trim(coalesce(p_note, '')), 300), ''),
    case when p_lat between -90 and 90 then p_lat end, case when p_lng between -180 and 180 then p_lng end)
  returning id into rid;
  return jsonb_build_object('id', rid, 'receipt_no', n);
end $$;
revoke all on function public.haul_receipt_add(uuid, text, text, text, double precision, double precision) from public, anon;
grant execute on function public.haul_receipt_add(uuid, text, text, text, double precision, double precision) to authenticated;
