-- Planlægning fra kortet: en plancelle kan høre til en strækning på en tegning (element-numre, længde og midtpunkt).
alter table public.plan_cells
  add column if not exists map_id uuid references public.site_maps(id) on delete set null,
  add column if not exists map_items integer[],
  add column if not exists map_len numeric,
  add column if not exists map_pos jsonb;
create index if not exists plan_cells_map_idx on public.plan_cells (map_id) where map_id is not null;
