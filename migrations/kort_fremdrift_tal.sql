-- Fremdrift pr. tegning (anvendt som migration kort_fremdrift_tal)
alter table public.site_maps
  add column if not exists prog_layers text[],
  add column if not exists prog_total_m numeric,
  add column if not exists prog_total_wells integer,
  add column if not exists prog_done_m numeric,
  add column if not exists prog_done_wells integer,
  add column if not exists prog_at timestamptz;
