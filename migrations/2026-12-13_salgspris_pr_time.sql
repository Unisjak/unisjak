-- Salgspris pr. time på lønprofiler og maskiner (bruges af økonomi-overblikket)
alter table public.cost_profiles add column if not exists sale_hour numeric check (sale_hour is null or sale_hour >= 0);
alter table public.price_assets add column if not exists sale_hour numeric check (sale_hour is null or sale_hour >= 0);
