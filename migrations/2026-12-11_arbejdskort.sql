-- Arbejdskort: besked fra leder til medarbejder om ny sag (hvor, hvornår, hvad, hvem). Kvittering via wc_ack.
create table if not exists public.work_cards (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  sag_name text not null default '', sag_address text, sag_lat double precision, sag_lng double precision,
  d_from date not null,
  meet_time text check (meet_time is null or char_length(meet_time) <= 20),
  meet_place text check (meet_place is null or char_length(meet_place) <= 300),
  task text check (task is null or char_length(task) <= 4000),
  contact_name text check (contact_name is null or char_length(contact_name) <= 120),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 40),
  with_text text check (with_text is null or char_length(with_text) <= 500),
  bring text check (bring is null or char_length(bring) <= 1500),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  ack_at timestamptz
);
create index if not exists work_cards_user_idx on public.work_cards (user_id, d_from desc);
create index if not exists work_cards_co_idx on public.work_cards (company_id, created_at desc);
alter table public.work_cards enable row level security;
drop policy if exists wc_mgr on public.work_cards;
create policy wc_mgr on public.work_cards for all to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or (select private.wh_mgr())))
  with check (company_id = (select private.my_company_id()) and ((select private.is_manager()) or (select private.wh_mgr())));
drop policy if exists wc_own on public.work_cards;
create policy wc_own on public.work_cards for select to authenticated using (user_id = (select auth.uid()));
create or replace function public.wc_ack(p_id uuid) returns void language sql security definer set search_path = '' as $$
  update public.work_cards set ack_at = now() where id = p_id and user_id = auth.uid() and ack_at is null;
$$;
revoke all on function public.wc_ack(uuid) from public, anon;
grant execute on function public.wc_ack(uuid) to authenticated;
