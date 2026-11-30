alter table public.site_maps add column if not exists tiles jsonb;
comment on column public.site_maps.tiles is 'Store tegninger: {n, size:512, base:"firma/projekt/kortid/", nx:[..], ny:[..]} – fliser ligger som base/<niveau>/<x>_<y>.jpg. NULL = ét enkelt billede (file_path).';
alter table public.profiles add column if not exists features jsonb not null default '{}'::jsonb;

-- Store tegninger (fliser/DWG) er op til ca. 12.000 px: udvid grænsen fra 8000 til 20000
alter table public.site_maps drop constraint if exists site_maps_width_check, drop constraint if exists site_maps_height_check;
alter table public.site_maps add constraint site_maps_width_check check (width >= 100 and width <= 20000), add constraint site_maps_height_check check (height >= 100 and height <= 20000);

-- DWG-kort tegnes op til 30.000 px: udvid grænsen til 60.000
alter table public.site_maps drop constraint if exists site_maps_width_check, drop constraint if exists site_maps_height_check;
alter table public.site_maps add constraint site_maps_width_check check (width >= 100 and width <= 60000), add constraint site_maps_height_check check (height >= 100 and height <= 60000);

-- Danske landmålersystemer: DKTM1-4 (ETRS89) ud over UTM32/33
alter table public.site_maps drop constraint if exists site_maps_crs_check;
alter table public.site_maps add constraint site_maps_crs_check check (crs = any (array['EPSG:25832','EPSG:25833','EPSG:4093','EPSG:4094','EPSG:4095','EPSG:4096','WGS84']));
-- bucket tillader nu også application/json (features.json til DWG-kort)
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','application/json'] where id = 'site-maps';
