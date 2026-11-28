-- Medarbejdere registrerer selv eget fravær (syg, ferie, barns sygedag, afspadsering, andet).
-- Kun eget fravær; ikke på godkendte/låste dage; eksporterede rækker røres ikke.
create or replace function public.absence_add_self(p_from date, p_to date, p_kind text, p_hours numeric default null, p_note text default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare d date; n integer := 0; c uuid := private.my_company_id(); u uuid := auth.uid(); wk date; t date; found_row boolean;
begin
  if u is null or c is null then raise exception 'Du er ikke logget ind'; end if;
  if private.is_guest() then raise exception 'Gæster kan ikke registrere fravær'; end if;
  if not exists (select 1 from public.profiles where id = u and company_id = c) then raise exception 'Medarbejderen findes ikke'; end if;
  if p_kind not in ('syg','ferie','barn_syg','afspadsering','andet') then raise exception 'Ukendt fraværstype'; end if;
  if p_from is null or p_to is null or p_to < p_from then raise exception 'Slutdato er før startdato'; end if;
  if p_to - p_from > 120 then raise exception 'Vælg højst 120 dage ad gangen'; end if;
  if p_hours is not null and (p_hours <= 0 or p_hours > 24) then raise exception 'Timer pr. dag skal være mellem 0 og 24'; end if;
  for d in select g::date from generate_series(p_from, p_to, interval '1 day') g loop
    if extract(isodow from d) <= 5 or p_from = p_to then
      wk := date_trunc('week', d)::date;
      select approved_through into t from public.week_approvals where user_id = u and week_start = wk;
      found_row := found;
      if found_row and d <= coalesce(t, wk + 6) then raise exception 'Dagen % er godkendt og låst – kontakt admin', to_char(d, 'DD.MM.YYYY'); end if;
      insert into public.absences (company_id, user_id, work_date, kind, hours, note, created_by)
        values (c, u, d, p_kind, p_hours, nullif(left(btrim(coalesce(p_note, '')), 500), ''), u)
      on conflict (user_id, work_date) do update
        set kind = excluded.kind, hours = excluded.hours, note = excluded.note, created_by = excluded.created_by
        where public.absences.exported_at is null;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

create or replace function public.absence_delete_self(p_ids uuid[])
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer; u uuid := auth.uid();
begin
  if u is null then raise exception 'Du er ikke logget ind'; end if;
  delete from public.absences a
   where a.id = any(p_ids) and a.user_id = u and a.exported_at is null
     and not exists (select 1 from public.week_approvals w where w.user_id = u and w.week_start = date_trunc('week', a.work_date)::date
                       and a.work_date <= coalesce(w.approved_through, w.week_start + 6));
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.absence_add_self(date, date, text, numeric, text) from public, anon;
revoke all on function public.absence_delete_self(uuid[]) from public, anon;
grant execute on function public.absence_add_self(date, date, text, numeric, text) to authenticated;
grant execute on function public.absence_delete_self(uuid[]) to authenticated;
