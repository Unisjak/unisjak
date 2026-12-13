-- Hvem er hvor på tværs af virksomheder: sagens ejer kan placere folk fra underentreprenører, der er koblet på sagen.
-- En booking tilhører altid sagens ejer (wh_bookings.company_id = projects.company_id).
-- Underentreprenøren kan se og flytte/fjerne sine egne folk (via wh_place), men ikke andres.

create or replace function private.wh_ext_ok(p_user uuid, p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.project_participants pp join public.project_companies pc
                   on pc.project_id = pp.project_id and pc.company_id = pp.company_id
                 where pp.user_id = p_user and pp.project_id = p_project and pc.status = 'active')
$$;
revoke all on function private.wh_ext_ok(uuid, uuid) from public, anon;

create or replace function private.wh_check() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.projects where id = new.project_id and company_id = new.company_id) then raise exception 'Sagen hører ikke til virksomheden'; end if;
  if new.user_id is not null and not exists (select 1 from public.profiles where id = new.user_id and company_id = new.company_id)
     and not private.wh_ext_ok(new.user_id, new.project_id) then raise exception 'Personen hører ikke til virksomheden eller sagen'; end if;
  if new.resource_id is not null and not exists (select 1 from public.plan_resources where id = new.resource_id and company_id = new.company_id) then raise exception 'Maskinen hører ikke til virksomheden'; end if;
  return new;
end $$;

-- ledere ser bookinger af deres egne folk, også når sagen tilhører en anden virksomhed
drop policy if exists wh_bookings_own_people on public.wh_bookings;
create policy wh_bookings_own_people on public.wh_bookings for select to authenticated
  using ((select private.wh_mgr()) and exists (select 1 from public.profiles p where p.id = wh_bookings.user_id and p.company_id = (select private.my_company_id())));

create or replace function public.wh_place(p_user uuid, p_resource uuid, p_from date, p_to date, p_project uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare r record; cid uuid := (select private.my_company_id()); pco uuid; ucid uuid;
begin
  if not (select private.wh_mgr()) then raise exception 'Kun ledere kan planlægge'; end if;
  if (p_user is null) = (p_resource is null) then raise exception 'Vælg enten person eller maskine'; end if;
  if p_to < p_from then raise exception 'Slutdato før startdato'; end if;
  if p_user is not null then select company_id into ucid from public.profiles where id = p_user; end if;
  if p_resource is not null and not exists (select 1 from public.plan_resources where id = p_resource and company_id = cid) then raise exception 'Maskinen hører ikke til virksomheden'; end if;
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
    elsif pco <> cid then raise exception 'Maskiner kan kun placeres på egne sager';
    end if;
  elsif p_user is not null and ucid is distinct from cid and not exists (select 1 from public.wh_bookings where user_id = p_user and company_id = cid) then
    raise exception 'Personen hører ikke til virksomheden';
  end if;
  -- ryd det, man selv må ændre: bookinger i egen virksomhed, eller egne folks bookinger hos andre
  for r in select * from public.wh_bookings
           where d_from <= p_to and d_to >= p_from
             and ((p_user is not null and user_id = p_user and (company_id = cid or ucid = cid)) or (p_resource is not null and resource_id = p_resource and company_id = cid))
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
