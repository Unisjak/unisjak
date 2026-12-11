-- Omkostninger under Priser og tilbud: lønprofiler, maskiner/biler, personer. Kun admin + projektchef (private.price_mgr()).
create table if not exists public.cost_profiles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  agreement text not null default '' check (char_length(agreement) <= 60),
  wage numeric not null default 0 check (wage >= 0),
  posts jsonb not null default '[]'::jsonb,
  paid_hours numeric not null default 1924 check (paid_hours > 0),
  sales_hours numeric not null default 1600 check (sales_hours > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.price_assets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null default 'maskine' check (kind in ('maskine','bil','andet')),
  name text not null check (char_length(name) between 1 and 80),
  posts jsonb not null default '[]'::jsonb,
  use_days numeric not null default 21 check (use_days > 0 and use_days <= 31),
  hours_day numeric not null default 7.4 check (hours_day > 0 and hours_day <= 24),
  resource_id uuid references public.plan_resources(id) on delete set null,
  driver_profile_id uuid references public.cost_profiles(id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.price_person (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  profile_id uuid references public.cost_profiles(id) on delete set null,
  primary key (company_id, user_id)
);
alter table public.price_items
  add column if not exists profile_id uuid references public.cost_profiles(id) on delete set null,
  add column if not exists asset_id uuid references public.price_assets(id) on delete set null,
  add column if not exists with_driver boolean not null default false,
  add column if not exists driver_profile_id uuid references public.cost_profiles(id) on delete set null,
  add column if not exists include_pass boolean not null default false;

do $$ declare t text; begin
  foreach t in array array['cost_profiles','price_assets','price_person'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t||'_mgr', t);
    execute format($p$create policy %I on public.%I for all to authenticated
      using (company_id = private.my_company_id() and private.price_mgr())
      with check (company_id = private.my_company_id() and private.price_mgr())$p$, t||'_mgr', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
