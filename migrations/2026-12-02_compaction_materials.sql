-- Materialer til komprimeringsmålinger (admin kan tilpasse listen)
alter table public.companies add column if not exists compaction_materials jsonb not null default '["Råjord","Stabilgrus","Bundsand"]'::jsonb;
comment on column public.companies.compaction_materials is 'Materialeliste til komprimering: ["Råjord","Stabilgrus","Bundsand"]';
