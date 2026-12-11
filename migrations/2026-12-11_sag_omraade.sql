-- Sagens arbejdsområde: {"pts":[[lat,lng],...],"w":150}  (w = meter fra linjen/punktet). Bruges til automatisk valg af sag ud fra GPS.
alter table public.projects add column if not exists area jsonb;
alter table public.projects drop constraint if exists projects_area_check;
alter table public.projects add constraint projects_area_check check (area is null or (jsonb_typeof(area) = 'object' and jsonb_typeof(area->'pts') = 'array' and jsonb_array_length(area->'pts') between 1 and 200));
