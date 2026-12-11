-- Priser og tilbud (tilvalg under Fakturering): kostpris + avance → salgspris. Kun admin og projektchef.
create or replace function private.price_mgr() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role::text in ('admin','projektchef') from public.profiles where id = auth.uid() and active), false)
$$;
revoke all on function private.price_mgr() from public, anon;
grant execute on function private.price_mgr() to authenticated;

create table if not exists public.price_settings (
  company_id uuid primary key references public.companies(id) on delete cascade,
  markup_pct numeric not null default 25 check (markup_pct >= 0 and markup_pct <= 1000),
  target_pct numeric not null default 15 check (target_pct >= 0 and target_pct < 100),
  vat_pct numeric not null default 25 check (vat_pct >= 0 and vat_pct <= 100),
  valid_days int not null default 30 check (valid_days between 1 and 365),
  quote_seq int not null default 0
);
create table if not exists public.price_groups (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  markup_pct numeric not null check (markup_pct >= 0 and markup_pct <= 1000),
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.price_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null default 'vare' check (kind in ('vare','time','maskine')),
  name text not null check (char_length(name) between 1 and 200),
  unit text not null default 'stk' check (char_length(unit) <= 20),
  cost numeric not null default 0 check (cost >= 0),
  markup_pct numeric check (markup_pct is null or (markup_pct >= 0 and markup_pct <= 1000)),
  group_id uuid references public.price_groups(id) on delete set null,
  item_no text check (item_no is null or char_length(item_no) <= 60),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists price_items_co on public.price_items (company_id, active);
create table if not exists public.price_customer_markups (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  group_id uuid references public.price_groups(id) on delete cascade,
  markup_pct numeric not null check (markup_pct >= 0 and markup_pct <= 1000),
  unique nulls not distinct (customer_id, group_id)
);
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  no int not null,
  customer_id uuid references public.customers(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  title text check (title is null or char_length(title) <= 200),
  status text not null default 'kladde' check (status in ('kladde','sendt','godkendt','afvist')),
  vat_pct numeric not null default 25,
  valid_until date,
  note text check (note is null or char_length(note) <= 2000),
  sent_at timestamptz, decided_at timestamptz,
  invoice_id uuid references public.invoices(id) on delete set null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, no)
);
create table if not exists public.quote_lines (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  sort int not null default 0,
  kind text not null default 'fri' check (kind in ('vare','time','maskine','fri')),
  item_id uuid references public.price_items(id) on delete set null,
  text text not null check (char_length(text) between 1 and 300),
  qty numeric not null default 1,
  unit text check (unit is null or char_length(unit) <= 20),
  item_no text,
  cost numeric not null default 0,
  markup_pct numeric not null default 0,
  price numeric not null default 0,
  manual boolean not null default false,
  src text
);
create index if not exists quote_lines_q on public.quote_lines (quote_id);

do $$ declare t text; begin
  foreach t in array array['price_settings','price_groups','price_items','price_customer_markups','quotes','quote_lines'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t||'_mgr', t);
    execute format('create policy %I on public.%I for all to authenticated using (company_id = (select private.my_company_id()) and (select private.price_mgr())) with check (company_id = (select private.my_company_id()) and (select private.price_mgr()))', t||'_mgr', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- næste tilbudsnummer (løbende pr. virksomhed)
create or replace function public.next_quote_no() returns int
language plpgsql security invoker set search_path = '' as $$
declare cid uuid := (select private.my_company_id()); n int;
begin
  if not (select private.price_mgr()) then raise exception 'Kun admin og projektchef'; end if;
  insert into public.price_settings (company_id, quote_seq) values (cid, 1)
    on conflict (company_id) do update set quote_seq = public.price_settings.quote_seq + 1
    returning quote_seq into n;
  return n;
end $$;
revoke all on function public.next_quote_no() from public, anon;
grant execute on function public.next_quote_no() to authenticated;

-- Kundetype: erhverv (priser ekskl. moms + moms) eller privat (priser vist inkl. moms)
alter table public.customers add column if not exists cust_type text default 'b2b' check (cust_type is null or cust_type in ('b2b','b2c'));
alter table public.quotes add column if not exists vat_incl boolean not null default false;
update public.customers set cust_type='b2b' where cust_type is null;
