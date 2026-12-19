-- Kørselsordre: hvor på pladsen der skal leveres (aflæsningssted fra pladsvejledningen med meterstation, eller fri tekst),
-- til-tidspunkt og kontakt på pladsen. Vognmand og chauffør kan hente pladsvejledningens link til sagen.
alter table public.haul_orders add column if not exists deliver_to text check (deliver_to is null or char_length(deliver_to) <= 120);
alter table public.haul_orders add column if not exists site_point_id uuid references public.site_points(id) on delete set null;
alter table public.haul_orders add column if not exists t_to time;
alter table public.haul_orders add column if not exists contact_phone text check (contact_phone is null or char_length(contact_phone) <= 30);

drop function if exists public.haul_order_create(uuid, uuid, date, time, text, text, numeric, text, integer, text);
create or replace function public.haul_order_create(p_project uuid, p_hauler uuid, p_date date, p_t_from time, p_material text, p_load_from text,
  p_qty numeric, p_unit text, p_trucks integer, p_note text, p_deliver_to text default null, p_point uuid default null, p_t_to time default null, p_contact text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare cid uuid := (select private.my_company_id()); oid uuid; n integer; pt record; dl text := nullif(left(trim(coalesce(p_deliver_to, '')), 120), '');
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere kan bestille kørsel'; end if;
  if p_date is null or p_date < current_date - 1 then raise exception 'Vælg en dato'; end if;
  if not private.haul_on_project(p_project, cid) then raise exception 'Du er ikke på sagen'; end if;
  if not exists (select 1 from public.companies c where c.id = p_hauler and coalesce((c.modules->>'vognmand')::boolean, false)) then raise exception 'Firmaet tager ikke imod kørselsordrer'; end if;
  if p_hauler <> cid and not private.haul_on_project(p_project, p_hauler) then raise exception 'Vognmanden er ikke på sagen'; end if;
  if p_point is not null then
    select name, station into pt from public.site_points where id = p_point and project_id = p_project and active;
    if not found then raise exception 'Aflæsningsstedet findes ikke på sagen'; end if;
    dl := left(coalesce('St. ' || nullif(pt.station, '') || ' · ', '') || pt.name, 120);
  end if;
  select coalesce(max(order_no), 0) + 1 into n from public.haul_orders where hauler_company_id = p_hauler;
  insert into public.haul_orders (order_no, orderer_company_id, hauler_company_id, project_id, work_date, t_from, t_to, material, load_from, qty, unit, trucks, note, status, deliver_to, site_point_id, contact_phone)
  values (n, cid, p_hauler, p_project, p_date, p_t_from, p_t_to, nullif(left(trim(coalesce(p_material, '')), 60), ''), nullif(left(trim(coalesce(p_load_from, '')), 120), ''),
    case when p_qty > 0 and p_qty < 100000 then p_qty end, case when p_unit in ('laes', 'ton', 'time') then p_unit else 'laes' end,
    least(50, greatest(1, coalesce(p_trucks, 1))), nullif(left(trim(coalesce(p_note, '')), 500), ''), case when p_hauler = cid then 'accepteret' else 'ny' end,
    dl, p_point, nullif(left(regexp_replace(coalesce(p_contact, ''), '[^0-9+ ]', '', 'g'), 30), ''))
  returning id into oid;
  return oid;
end $$;
revoke all on function public.haul_order_create(uuid, uuid, date, time, text, text, numeric, text, integer, text, text, uuid, time, text) from public, anon;
grant execute on function public.haul_order_create(uuid, uuid, date, time, text, text, numeric, text, integer, text, text, uuid, time, text) to authenticated;

drop function if exists public.haul_orders_list(date, date);
create or replace function public.haul_orders_list(p_from date, p_to date)
returns table (id uuid, order_no integer, orderer_company_id uuid, orderer_name text, hauler_company_id uuid, hauler_name text, project_id uuid, project_name text, project_address text,
  work_date date, t_from time, material text, load_from text, qty numeric, unit text, trucks smallint, note text, status text, status_note text, created_at timestamptz,
  loads_done integer, tons numeric, trucks_planned integer, t_to time, deliver_to text, site_point_id uuid, contact_phone text, guide_token text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.order_no, o.orderer_company_id, oc.name, o.hauler_company_id, hc.name, o.project_id, p.name, p.address,
    o.work_date, o.t_from, o.material, o.load_from, o.qty, o.unit, o.trucks, o.note, o.status, o.status_note, o.created_at,
    coalesce((select sum(s.loads_done) from public.wh_stops s where s.order_id = o.id), 0)::int,
    coalesce((select sum(t.tons) from public.wh_tickets t join public.wh_stops s on s.resource_id = t.resource_id and s.project_id = t.project_id and s.work_date = t.work_date where s.order_id = o.id), 0),
    (select count(distinct s.resource_id) from public.wh_stops s where s.order_id = o.id)::int,
    o.t_to, o.deliver_to, o.site_point_id, o.contact_phone,
    (select g.token from public.site_gates g where g.project_id = o.project_id and g.active)
  from public.haul_orders o join public.companies oc on oc.id = o.orderer_company_id join public.companies hc on hc.id = o.hauler_company_id join public.projects p on p.id = o.project_id
  where (select private.my_company_id()) in (o.orderer_company_id, o.hauler_company_id) and ((select private.wh_mgr()) or (select private.is_manager()))
    and o.work_date between p_from and p_to
  order by o.work_date, o.t_from nulls last, o.created_at
$$;
revoke all on function public.haul_orders_list(date, date) from public, anon;
grant execute on function public.haul_orders_list(date, date) to authenticated;

-- aflæsningssteder + pladsvejledningens link for en sag: for alle, der er på sagen (bestiller, vognmand, chauffør)
create or replace function public.haul_site(p_project uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare cid uuid := (select private.my_company_id()); tok text;
begin
  if cid is null or not coalesce(private.haul_on_project(p_project, cid), false) then return null; end if;
  select token into tok from public.site_gates where project_id = p_project and active;
  if tok is null then return null; end if;
  return jsonb_build_object('token', tok, 'points', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'station', station) order by sort, station, name)
    from public.site_points where project_id = p_project and active and kind = 'aflaes'), '[]'::jsonb));
end $$;
revoke all on function public.haul_site(uuid) from public, anon;
grant execute on function public.haul_site(uuid) to authenticated;
