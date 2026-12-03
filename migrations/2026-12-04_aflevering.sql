-- Aflevering (Bygherre): mangelliste pr. hus og køber-kvittering med underskrift.
create table if not exists public.handover_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null references public.projects(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 300),
  fag text, due_date date, done_at timestamptz,
  created_by uuid default auth.uid(), created_at timestamptz not null default now()
);
create index if not exists handover_items_proj on public.handover_items(project_id);
create table if not exists public.handovers (
  project_id uuid primary key references public.projects(id) on delete cascade,
  company_id uuid not null,
  buyer_name text not null, buyer_email text,
  signature text, signed_at timestamptz not null default now(),
  signed_by uuid default auth.uid(), remind_at date not null
);
alter table public.handover_items enable row level security;
alter table public.handovers enable row level security;
create policy hi_select on public.handover_items for select to authenticated using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy hi_write on public.handover_items for all to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager())) with check (company_id = (select private.my_company_id()) and (select private.is_manager()) and exists (select 1 from public.projects p where p.id = project_id and p.company_id = handover_items.company_id));
create policy ho_select on public.handovers for select to authenticated using (company_id = (select private.my_company_id()) and ((select private.is_manager()) or private.is_project_member(project_id)));
create policy ho_write on public.handovers for all to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager())) with check (company_id = (select private.my_company_id()) and (select private.is_manager()) and exists (select 1 from public.projects p where p.id = project_id and p.company_id = handovers.company_id));
revoke all on public.handover_items, public.handovers from anon;
grant select, insert, update, delete on public.handover_items, public.handovers to authenticated;

-- Ændret: mangler er KS-punkter (afvigelser) markeret til aflevering. Den separate liste er droppet.
alter table public.photo_entries add column if not exists handover boolean not null default false, add column if not exists due_date date;
create index if not exists photo_entries_handover on public.photo_entries(project_id) where handover;
drop table if exists public.handover_items;
