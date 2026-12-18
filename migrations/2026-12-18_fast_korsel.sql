-- Fast kørsel for speditører (fx Birn Transport for DSV/NTG):
-- lande fra førerkortet (udlandsdøgn), dokumenter på turen (fragtbrev/CMR, tur fra WhatsApp) og chaufføren ser sin lastbils faste placering.

alter table public.tacho_days add column if not exists countries text[] check (countries is null or cardinality(countries) <= 20);

-- chaufføren må se placeringer af den lastbil, han er fast fører på (Min dag ved fast kørsel)
drop policy if exists wh_bookings_driver on public.wh_bookings;
create policy wh_bookings_driver on public.wh_bookings for select to authenticated
  using (exists (select 1 from public.plan_resources r where r.id = wh_bookings.resource_id and r.driver_id = (select auth.uid())));

create table if not exists public.wh_docs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,          -- lastbilens ejer
  resource_id uuid references public.plan_resources(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  work_date date not null,
  kind text not null check (kind in ('cmr', 'tur')),
  ref text check (ref is null or char_length(ref) <= 60),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 6000),
  photo_path text check (photo_path is null or char_length(photo_path) <= 300),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists wh_docs_day on public.wh_docs (company_id, work_date);
alter table public.wh_docs enable row level security;
drop policy if exists wh_docs_read on public.wh_docs;
create policy wh_docs_read on public.wh_docs for select to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.wh_mgr()) or (select private.is_manager()) or created_by = (select auth.uid())
    or exists (select 1 from public.plan_resources r where r.id = wh_docs.resource_id and r.driver_id = (select auth.uid()))));
revoke all on public.wh_docs from anon;
grant select on public.wh_docs to authenticated;

create or replace function public.wh_doc_add(p_res uuid, p_project uuid, p_date date, p_kind text, p_ref text, p_data jsonb, p_photo text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare cid uuid := (select private.my_company_id()); rco uuid; drv uuid; did uuid;
begin
  if p_kind not in ('cmr', 'tur') then raise exception 'Ukendt dokument'; end if;
  if p_date is null or p_date > current_date + 7 or p_date < current_date - 60 then raise exception 'Ugyldig dato'; end if;
  if p_res is not null then
    select company_id, driver_id into rco, drv from public.plan_resources where id = p_res;
    if rco is null or rco <> cid then raise exception 'Lastbilen hører ikke til virksomheden'; end if;
    if drv is distinct from auth.uid() and not coalesce((select private.wh_mgr()), false) then raise exception 'Kun føreren eller en leder'; end if;
  end if;
  if p_project is not null and not coalesce(private.haul_on_project(p_project, cid), false) then raise exception 'Sagen er ikke jeres'; end if;
  if p_photo is not null and split_part(p_photo, '/', 1) <> cid::text then raise exception 'Ugyldigt foto'; end if;
  insert into public.wh_docs (company_id, resource_id, project_id, work_date, kind, ref, data, photo_path)
  values (cid, p_res, p_project, p_date, p_kind, nullif(left(trim(coalesce(p_ref, '')), 60), ''), coalesce(p_data, '{}'::jsonb), nullif(p_photo, ''))
  returning id into did;
  return did;
end $$;
revoke all on function public.wh_doc_add(uuid, uuid, date, text, text, jsonb, text) from public, anon;
grant execute on function public.wh_doc_add(uuid, uuid, date, text, text, jsonb, text) to authenticated;

create or replace function public.wh_doc_del(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.wh_docs where id = p_id and company_id = (select private.my_company_id())
    and (coalesce((select private.wh_mgr()), false) or (created_by = auth.uid() and created_at > now() - interval '18 hours'));
end $$;
revoke all on function public.wh_doc_del(uuid) from public, anon;
grant execute on function public.wh_doc_del(uuid) to authenticated;
