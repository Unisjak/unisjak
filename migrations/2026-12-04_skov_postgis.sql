-- Skov GIS: PostGIS, gyldige geometrier, rumlige indekser, opslag, WMS-lag
create extension if not exists postgis with schema extensions;

alter table public.skov_layers add column if not exists geom extensions.geometry(Geometry,4326);
alter table public.skov_layers add column if not exists crs_src text;
alter table public.skov_layers add column if not exists meta jsonb;
alter table public.skov_layers alter column geojson drop not null;
alter table public.skov_layers drop constraint if exists skov_layers_kind_check;
alter table public.skov_layers add constraint skov_layers_kind_check check (kind = any (array['pas_paa','spor','hugst','andet','wms']));

create or replace function private.skov_layer_geom() returns trigger language plpgsql set search_path = '' as $$
declare f jsonb; g extensions.geometry; arr extensions.geometry[] := '{}'; fs jsonb;
begin
  if new.kind = 'wms' then
    if new.meta is null or (new.meta->>'url') !~ '^https://' or coalesce(new.meta->>'layers','') = '' then raise exception 'Kortlaget mangler adresse (https) eller lagnavn'; end if;
    new.geom := null; return new;
  end if;
  if new.geojson is null then new.geom := null; return new; end if;
  fs := case new.geojson->>'type'
    when 'FeatureCollection' then coalesce(new.geojson->'features','[]'::jsonb)
    when 'Feature' then jsonb_build_array(new.geojson)
    else jsonb_build_array(jsonb_build_object('geometry', new.geojson)) end;
  for f in select * from jsonb_array_elements(fs) loop
    if jsonb_typeof(f->'geometry') is distinct from 'object' then continue; end if;
    begin
      g := extensions.st_setsrid(extensions.st_geomfromgeojson((f->'geometry')::text), 4326);
    exception when others then
      raise exception 'Kortfilen indeholder en ugyldig figur';
    end;
    if g is null or extensions.st_isempty(g) then continue; end if;
    if not extensions.st_isvalid(g) then g := extensions.st_makevalid(g); end if;
    if extensions.st_xmin(g) < 6 or extensions.st_xmax(g) > 16 or extensions.st_ymin(g) < 54 or extensions.st_ymax(g) > 58 then
      raise exception 'Figurerne ligger uden for Danmark. Er kortet i WGS84 (EPSG:4326)?';
    end if;
    arr := arr || g;
  end loop;
  new.geom := case when cardinality(arr) = 0 then null else extensions.st_collect(arr) end;
  return new;
end $$;

drop trigger if exists trg_skov_layer_geom on public.skov_layers;
create trigger trg_skov_layer_geom before insert or update of geojson, kind, meta on public.skov_layers for each row execute function private.skov_layer_geom();
update public.skov_layers set geojson = geojson where kind <> 'wms';
create index if not exists skov_layers_geom_gist on public.skov_layers using gist (geom);
create index if not exists photo_entries_geog_gist on public.photo_entries using gist (((extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326))::extensions.geography)) where lat is not null and lng is not null;

-- Opslag: hvilke Pas På-/hugstområder ligger punktet i, eller tæt på (meter, geografisk afstand). RLS gælder (security invoker).
create or replace function public.skov_locate(p_lat double precision, p_lng double precision, p_acc double precision default 0, p_project uuid default null)
returns jsonb language sql stable set search_path = '' as $$
  with pt as (select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326) g),
  hit as (
    select l.id, l.project_id, l.kind, l.name,
      extensions.st_covers(l.geom, pt.g) as inside,
      extensions.st_distance(l.geom::extensions.geography, pt.g::extensions.geography) as d
    from public.skov_layers l, pt
    where l.geom is not null and l.kind in ('pas_paa','hugst')
      and (p_project is null or l.project_id = p_project)
      and extensions.st_dwithin(l.geom::extensions.geography, pt.g::extensions.geography, greatest(coalesce(p_acc,0), 25) + 5)
  )
  select coalesce(jsonb_agg(jsonb_build_object('layer', id, 'project', project_id, 'kind', kind, 'name', name, 'inside', inside, 'dist_m', round(d::numeric,1)) order by d), '[]'::jsonb) from hit
$$;
grant execute on function public.skov_locate(double precision,double precision,double precision,uuid) to authenticated;
