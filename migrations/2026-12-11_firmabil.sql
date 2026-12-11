alter table public.price_person add column if not exists car_asset_id uuid references public.price_assets(id) on delete set null;
