-- Kalender i Kontrolcenteret: aftaler med tidspunkt (kun superadmin)
create table if not exists public.crm_appointments (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.crm_accounts(id) on delete set null,
  title text not null check (length(title) between 1 and 200),
  kind text not null default 'opkald' check (kind in ('opkald','moede','opfoelgning','andet')),
  starts_at timestamptz not null,
  duration_min int not null default 30 check (duration_min between 5 and 600),
  note text,
  done boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists crm_appointments_starts_idx on public.crm_appointments (starts_at);
create index if not exists crm_appointments_acct_idx on public.crm_appointments (account_id);
grant select, insert, update, delete on public.crm_appointments to authenticated;
alter table public.crm_appointments enable row level security;
drop policy if exists crm_appointments_sa on public.crm_appointments;
create policy crm_appointments_sa on public.crm_appointments for all to authenticated
  using ((select private.is_superadmin())) with check ((select private.is_superadmin()));
do $$ begin
  alter publication supabase_realtime add table public.crm_appointments;
exception when others then null; end $$;
