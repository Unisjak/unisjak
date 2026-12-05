-- Kundeoversigt: kunder/entreprenører/bygherrer pr. virksomhed + kobling fra sag til kunde
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  kind text not null default 'kunde' check (kind in ('kunde','bygherre','entreprenor','leverandor','andet')),
  status text not null default 'aktiv' check (status in ('aktiv','inaktiv')),
  cvr text check (cvr is null or char_length(cvr) <= 20),
  ean text check (ean is null or char_length(ean) <= 20),
  address text, zip text, city text,
  phone text, email text, web text,
  contact_name text, contact_title text, contact_phone text, contact_email text,
  billing_email text,
  payment_days int check (payment_days is null or payment_days between 0 and 365),
  notes text check (notes is null or char_length(notes) <= 4000),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists customers_company_idx on public.customers(company_id, name);
alter table public.customers enable row level security;
create policy cu_select on public.customers for select to authenticated using (company_id = private.my_company_id() and private.is_manager());
create policy cu_insert on public.customers for insert to authenticated with check (company_id = private.my_company_id() and private.is_manager());
create policy cu_update on public.customers for update to authenticated using (company_id = private.my_company_id() and private.is_manager()) with check (company_id = private.my_company_id() and private.is_manager());
create policy cu_delete on public.customers for delete to authenticated using (company_id = private.my_company_id() and private.is_manager());
grant select, insert, update, delete on public.customers to authenticated;
alter table public.projects add column if not exists customer_id uuid references public.customers(id) on delete set null;
create index if not exists projects_customer_idx on public.projects(customer_id);
alter table public.customers add column if not exists linked_company_id uuid references public.companies(id) on delete set null;
