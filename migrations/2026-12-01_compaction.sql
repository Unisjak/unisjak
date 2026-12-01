-- Komprimeringskontrol (isotopmåler, fx Xplorer 2): målingen gemmes på selve KS-punktet
alter table public.photo_entries add column if not exists compaction jsonb;
comment on column public.photo_entries.compaction is 'Komprimeringsmåling: wd, dd, moist, moist_pct, max_pct, voids_pct, pr_pct, depth_cm, sample_no, station, side, level, material, req_pct, read_by (ai|manual)';
