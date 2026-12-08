-- Fakturagrundlag (tilvalg): kundenummer fra regnskabssystemet + fakturakladder med linjer. Kun admin/projektleder i egen virksomhed.
alter table public.customers add column if not exists ext_no text check (ext_no is null or char_length(ext_no) <= 40);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  status text not null default 'kladde' check (status in ('kladde','klar','eksporteret')),
  invoice_date date not null default current_date,
  due_date date,
  reference text check (reference is null or char_length(reference) <= 200),
  note text check (note is null or char_length(note) <= 2000),
  period_from date,
  period_to date,
  exported_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists invoices_company_idx on public.invoices(company_id, created_at desc);
create index if not exists invoices_project_idx on public.invoices(project_id);

create table if not exists public.invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  sort int not null default 0,
  kind text not null default 'fri' check (kind in ('timer','materiale','ekstra','fri')),
  text text not null check (char_length(text) between 1 and 300),
  qty numeric not null default 1,
  unit text check (unit is null or char_length(unit) <= 20),
  item_no text check (item_no is null or char_length(item_no) <= 60),
  unit_price numeric,
  line_date date,
  detail jsonb
);
create index if not exists invoice_lines_inv_idx on public.invoice_lines(invoice_id, sort);

alter table public.invoices enable row level security;
alter table public.invoice_lines enable row level security;
create policy inv_all on public.invoices for all to authenticated
  using (company_id = private.my_company_id() and private.is_manager())
  with check (company_id = private.my_company_id() and private.is_manager());
create policy invl_all on public.invoice_lines for all to authenticated
  using (company_id = private.my_company_id() and private.is_manager())
  with check (company_id = private.my_company_id() and private.is_manager());
grant select, insert, update, delete on public.invoices, public.invoice_lines to authenticated;
