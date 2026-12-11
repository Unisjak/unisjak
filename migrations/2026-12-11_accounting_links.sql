create table if not exists public.accounting_links (
  company_id uuid primary key references public.companies(id) on delete cascade,
  provider text not null default 'e-conomic',
  grant_token text not null,
  agreement_name text,
  agreement_no text,
  created_by uuid,
  created_at timestamptz not null default now()
);
alter table public.accounting_links enable row level security;
revoke all on public.accounting_links from anon, authenticated;   -- tokenet læses kun af Netlify-funktionen (service role)
alter table public.invoices add column if not exists ext_ref text, add column if not exists ext_sent_at timestamptz;
