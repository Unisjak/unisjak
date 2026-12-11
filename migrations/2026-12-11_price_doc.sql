alter table public.price_settings add column if not exists doc jsonb not null default '{}'::jsonb;
