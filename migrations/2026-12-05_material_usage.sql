-- Materialeforbrug pr. sag (uden priser): hvad er brugt, hvem, hvornår, kilde (manuel/stemme/følgeseddel)
create table if not exists public.material_usage (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  qty numeric(12,3) not null check (qty > 0 and qty < 1000000),
  unit text not null default 'stk' check (char_length(unit) between 1 and 12),
  item_no text check (item_no is null or char_length(item_no) <= 40),
  supplier text check (supplier is null or char_length(supplier) <= 80),
  note text check (note is null or char_length(note) <= 300),
  used_on date not null default current_date,
  source text not null default 'manuel' check (source in ('manuel','stemme','foelgeseddel')),
  created_at timestamptz not null default now()
);
-- RLS: firma + (leder eller medlem af sagen); ret/slet kun egne linjer (ledere alle). Se policies mu_* i databasen.
