-- Maskiner kan deles mellem virksomheder i Hvem er hvor: ejeren vælger, hvilken hovedentreprenør en maskine deles med.
-- Hovedentreprenøren kan så placere maskinen på sine sager, hvor maskinens virksomhed er koblet på. Begge sider kan flytte/fjerne den.
create table if not exists public.resource_shares (
  resource_id uuid not null references public.plan_resources(id) on delete cascade,
  with_company_id uuid not null references public.companies(id) on delete cascade,
  owner_company_id uuid references public.companies(id) on delete cascade,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (resource_id, with_company_id)
);
grant select on public.resource_shares to authenticated;
alter table public.resource_shares enable row level security;
drop policy if exists resource_shares_sel on public.resource_shares;
create policy resource_shares_sel on public.resource_shares for select to authenticated
  using (with_company_id = (select private.my_company_id()) or owner_company_id = (select private.my_company_id()));

drop policy if exists plan_resources_shared_sel on public.plan_resources;
create policy plan_resources_shared_sel on public.plan_resources for select to authenticated
  using ((select private.wh_mgr()) and exists (select 1 from public.resource_shares s where s.resource_id = plan_resources.id and s.with_company_id = (select private.my_company_id())));

create or replace function public.wh_share_machine(p_resource uuid, p_with uuid, p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare cid uuid := (select private.my_company_id());
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere'; end if;
  if not exists (select 1 from public.plan_resources where id = p_resource and company_id = cid) then raise exception 'Maskinen hører ikke til virksomheden'; end if;
  if not exists (select 1 from public.project_companies where company_id = cid and owner_company_id = p_with and status = 'active') then raise exception 'Virksomheden er ikke hovedentreprenør på en af jeres sager'; end if;
  if p_on then
    insert into public.resource_shares (resource_id, with_company_id, owner_company_id) values (p_resource, p_with, cid) on conflict do nothing;
  else
    delete from public.resource_shares where resource_id = p_resource and with_company_id = p_with;
    delete from public.wh_bookings where resource_id = p_resource and company_id = p_with;
  end if;
end $$;
revoke all on function public.wh_share_machine(uuid, uuid, boolean) from public, anon;
grant execute on function public.wh_share_machine(uuid, uuid, boolean) to authenticated;

create or replace function private.wh_check() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.projects where id = new.project_id and company_id = new.company_id) then raise exception 'Sagen hører ikke til virksomheden'; end if;
  if new.user_id is not null and not exists (select 1 from public.profiles where id = new.user_id and company_id = new.company_id)
     and not private.wh_ext_ok(new.user_id, new.project_id) then raise exception 'Personen hører ikke til virksomheden eller sagen'; end if;
  if new.resource_id is not null and not exists (select 1 from public.plan_resources where id = new.resource_id and company_id = new.company_id)
     and not exists (select 1 from public.resource_shares where resource_id = new.resource_id and with_company_id = new.company_id) then raise exception 'Maskinen hører ikke til virksomheden eller er ikke delt'; end if;
  return new;
end $$;

-- ledere ser bookinger af deres egne maskiner, også på andres sager
drop policy if exists wh_bookings_own_machines on public.wh_bookings;
create policy wh_bookings_own_machines on public.wh_bookings for select to authenticated
  using ((select private.wh_mgr()) and exists (select 1 from public.plan_resources r where r.id = wh_bookings.resource_id and r.company_id = (select private.my_company_id())));

create or replace function public.wh_place(p_user uuid, p_resource uuid, p_from date, p_to date, p_project uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare r record; cid uuid := (select private.my_company_id()); pco uuid; ucid uuid; rco uuid;
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere kan planlægge'; end if;
  if (p_user is null) = (p_resource is null) then raise exception 'Vælg enten person eller maskine'; end if;
  if p_to < p_from then raise exception 'Slutdato før startdato'; end if;
  if p_user is not null then select company_id into ucid from public.profiles where id = p_user; end if;
  if p_resource is not null then
    select company_id into rco from public.plan_resources where id = p_resource;
    if rco is null then raise exception 'Maskinen findes ikke'; end if;
    if rco <> cid and not exists (select 1 from public.resource_shares where resource_id = p_resource and with_company_id = cid) then raise exception 'Maskinen er ikke delt med jer'; end if;
  end if;
  if p_project is not null then
    select company_id into pco from public.projects where id = p_project;
    if pco is null then raise exception 'Sagen findes ikke'; end if;
    if p_user is not null then
      if pco = cid then
        if ucid is distinct from cid and not private.wh_ext_ok(p_user, p_project) then raise exception 'Personen er ikke på sagen'; end if;
      elsif ucid = cid then
        if not exists (select 1 from public.project_companies where project_id = p_project and company_id = cid and status = 'active') then raise exception 'Sagen er ikke delt med jer'; end if;
      else raise exception 'Du kan kun placere egne folk på andres sager';
      end if;
    else
      if pco = cid then
        if rco <> cid and not exists (select 1 from public.project_companies where project_id = p_project and company_id = rco and status = 'active') then raise exception 'Maskinens virksomhed er ikke på sagen'; end if;
      elsif rco = cid then
        if not exists (select 1 from public.project_companies where project_id = p_project and company_id = cid and status = 'active') then raise exception 'Sagen er ikke delt med jer'; end if;
      else raise exception 'Du kan kun placere egne maskiner på andres sager';
      end if;
    end if;
  elsif p_user is not null and ucid is distinct from cid and not exists (select 1 from public.wh_bookings where user_id = p_user and company_id = cid) then
    raise exception 'Personen hører ikke til virksomheden';
  end if;
  for r in select * from public.wh_bookings
           where d_from <= p_to and d_to >= p_from
             and ((p_user is not null and user_id = p_user and (company_id = cid or ucid = cid))
               or (p_resource is not null and resource_id = p_resource and (company_id = cid or rco = cid)))
  loop
    if r.d_from < p_from and r.d_to > p_to then
      update public.wh_bookings set d_to = p_from - 1 where id = r.id;
      insert into public.wh_bookings (company_id, project_id, user_id, resource_id, d_from, d_to, note, created_by)
        values (r.company_id, r.project_id, r.user_id, r.resource_id, p_to + 1, r.d_to, r.note, r.created_by);
    elsif r.d_from < p_from then update public.wh_bookings set d_to = p_from - 1 where id = r.id;
    elsif r.d_to > p_to then update public.wh_bookings set d_from = p_to + 1 where id = r.id;
    else delete from public.wh_bookings where id = r.id;
    end if;
  end loop;
  if p_project is not null then
    insert into public.wh_bookings (company_id, project_id, user_id, resource_id, d_from, d_to, note, created_by)
      values (pco, p_project, p_user, p_resource, p_from, p_to, nullif(trim(coalesce(p_note, '')), ''), auth.uid());
  end if;
end $$;
revoke all on function public.wh_place(uuid, uuid, date, date, uuid, text) from public, anon;
grant execute on function public.wh_place(uuid, uuid, date, date, uuid, text) to authenticated;
