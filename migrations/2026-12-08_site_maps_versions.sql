alter table public.site_maps add column if not exists prev_id uuid references public.site_maps(id) on delete set null;
alter table public.site_maps add column if not exists archived_at timestamptz;
create index if not exists site_maps_prev_idx on public.site_maps(prev_id);
