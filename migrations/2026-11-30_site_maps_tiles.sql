alter table public.site_maps add column if not exists tiles jsonb;
comment on column public.site_maps.tiles is 'Store tegninger: {n, size:512, base:"firma/projekt/kortid/", nx:[..], ny:[..]} – fliser ligger som base/<niveau>/<x>_<y>.jpg. NULL = ét enkelt billede (file_path).';
alter table public.profiles add column if not exists features jsonb not null default '{}'::jsonb;
