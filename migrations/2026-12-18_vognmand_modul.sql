-- Vognmand-modul: firmaets opsætning (land, valuta, brændstoftillæg) og lastbilernes data til vejafgift/maut.
-- Satser tastes af vognmanden selv (de afhænger af vægt, akser og CO2-klasse og ændres af myndighederne).

alter table public.companies add column if not exists haul_cfg jsonb not null default '{}'::jsonb
  check (jsonb_typeof(haul_cfg) = 'object' and pg_column_size(haul_cfg) < 4000);

alter table public.plan_resources add column if not exists plate text check (plate is null or char_length(plate) <= 20);
alter table public.plan_resources add column if not exists toll_rate numeric(7, 3) check (toll_rate is null or (toll_rate >= 0 and toll_rate < 100));
alter table public.plan_resources add column if not exists toll_pct smallint not null default 100 check (toll_pct between 0 and 100);
alter table public.plan_resources add column if not exists co2_class smallint check (co2_class is null or co2_class between 1 and 5);
alter table public.plan_resources add column if not exists weight_class text check (weight_class is null or char_length(weight_class) <= 30);

-- companies har kolonnevise rettigheder: admin skal kunne gemme vognmandsopsætningen
grant update (haul_cfg) on public.companies to authenticated;
