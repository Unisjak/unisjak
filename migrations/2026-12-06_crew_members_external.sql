alter table public.plan_crew_members drop constraint if exists plan_crew_members_user_id_company_id_fkey;
alter table public.plan_crew_members add constraint plan_crew_members_user_id_fkey foreign key (user_id) references public.profiles(id) on update cascade on delete cascade;
create or replace function private.crew_member_ok() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.profiles p where p.id = new.user_id and p.company_id = new.company_id)
     or exists (select 1 from public.project_participants pp join public.project_companies pc on pc.project_id = pp.project_id and pc.company_id = pp.company_id
                where pp.user_id = new.user_id and pc.owner_company_id = new.company_id and pc.status = 'active') then
    return new;
  end if;
  raise exception 'Personen hører ikke til virksomheden eller en af jeres delte sager';
end $$;
drop trigger if exists trg_crew_member_ok on public.plan_crew_members;
create trigger trg_crew_member_ok before insert or update of user_id on public.plan_crew_members for each row execute function private.crew_member_ok();
