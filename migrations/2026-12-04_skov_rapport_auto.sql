-- Skov: når en kontrol eller egenopfølgning gemmes, sendes en kort rapport automatisk som besked på afdelingen
create or replace function private.skov_check_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare pj public.projects; nm text; t uuid; ttl text; res text; n_open int; body text;
begin
  select * into pj from public.projects where id = new.project_id;
  if pj.id is null then return new; end if;
  select full_name into nm from public.profiles where id = new.created_by;
  ttl := coalesce(nullif(pj.case_number, '') || ' – ', '') || pj.name;
  res := case new.result when 'godkendt' then 'I orden' when 'bemaerkning' then 'Bemærkning' else 'Afvigelse' end;
  select count(*) into n_open from public.photo_entries where project_id = new.project_id and kind = 'ks' and category = 'Afvigelse' and dev_closed_at is null;
  body := case when new.kind = 'kontrol' then 'Kontrol udført: ' else 'Egenopfølgning udført: ' end || res || E'.\n' ||
          n_open || case when n_open = 1 then ' åbent punkt.' else ' åbne punkter.' end ||
          coalesce(E'\n' || nullif(btrim(new.note), ''), '') || E'\n– ' || coalesce(nm, '');
  insert into public.conv_threads (company_id, project_id, channel, audience, subject, created_by)
    values (pj.company_id, new.project_id, 'intern', 'projekt', left((case when new.kind = 'kontrol' then 'Kontrol: ' else 'Egenopfølgning: ' end) || ttl || ' – ' || res, 200), new.created_by) returning id into t;
  perform private.conv_add_message(t, new.created_by, null, nm, 'tekst', left(body, 8000), '[]'::jsonb, 'app', null, null);
  return new;
exception when others then return new;   -- en fejl i beskeden må aldrig blokere selve kontrollen
end $$;
drop trigger if exists trg_skov_check_notify on public.skov_checks;
create trigger trg_skov_check_notify after insert on public.skov_checks for each row execute function private.skov_check_notify();
