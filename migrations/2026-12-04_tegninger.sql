-- Tegninger under Kort: fag, type og version pr. tegning. Alle på sagen kan se alle tegninger (eksisterende select-politik).
alter table public.site_maps add column if not exists fag text, add column if not exists kind text, add column if not exists version text;
grant update (fag, kind, version) on public.site_maps to authenticated;
