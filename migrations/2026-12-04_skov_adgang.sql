-- Skov: roller (driftsleder), delte sager (entreprenør med kode) og gæst (tilsyn) på skov_*-tabellerne
create or replace function private.skov_member(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.project_members pm
    join public.projects pj on pj.id = pm.project_id
    join public.companies c on c.id = pj.company_id
    join public.profiles pr on pr.id = pm.user_id and pr.active and pr.role::text <> 'gaest' and pr.company_id = pj.company_id
   where pm.project_id = p and pm.user_id = auth.uid() and c.modules->>'plan' = 'skov') $$;

create or replace function private.skov_see(p uuid, cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (cid = (select private.my_company_id()) and (private.is_manager() or private.manages(p) or private.is_project_member(p) or private.skov_member(p)))
      or (private.shared_member(p) and private.proj_in_company(p, cid))
      or (cid = (select private.tilsyn_company_id()) and private.tilsyn_member(p)) $$;

create or replace function private.skov_edit(p uuid, cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select cid = (select private.my_company_id()) and (private.is_manager() or private.manages_chef(p)) $$;

drop policy if exists si_select on public.skov_info; drop policy if exists si_write on public.skov_info;
create policy si_select on public.skov_info for select using (private.skov_see(project_id, company_id));
create policy si_write on public.skov_info for all using (private.skov_edit(project_id, company_id))
  with check (private.skov_edit(project_id, company_id) and exists (select 1 from public.projects p where p.id = skov_info.project_id and p.company_id = skov_info.company_id));

drop policy if exists sl_select on public.skov_layers; drop policy if exists sl_write on public.skov_layers;
create policy sl_select on public.skov_layers for select using (private.skov_see(project_id, company_id));
create policy sl_write on public.skov_layers for all using (private.skov_edit(project_id, company_id))
  with check (private.skov_edit(project_id, company_id) and exists (select 1 from public.projects p where p.id = skov_layers.project_id and p.company_id = skov_layers.company_id));

drop policy if exists sc_select on public.skov_checks; drop policy if exists sc_insert on public.skov_checks; drop policy if exists sc_manage on public.skov_checks; drop policy if exists sc_del on public.skov_checks;
create policy sc_select on public.skov_checks for select using (private.skov_see(project_id, company_id));
create policy sc_insert on public.skov_checks for insert with check (created_by = auth.uid() and (
  (company_id = (select private.my_company_id()) and (private.is_manager() or private.manages(project_id) or private.is_project_member(project_id) or private.skov_member(project_id)))
  or (kind = 'egen' and private.shared_member(project_id) and private.proj_in_company(project_id, company_id))));
create policy sc_manage on public.skov_checks for update using (private.skov_edit(project_id, company_id)) with check (private.skov_edit(project_id, company_id));
create policy sc_del on public.skov_checks for delete using (private.skov_edit(project_id, company_id));

-- Driftsleder (projektleder uden zoner) og gæst: se sager/punkter i Skov-firmaer
drop policy if exists projects_skov_member_select on public.projects;
create policy projects_skov_member_select on public.projects for select using (private.skov_member(id));
drop policy if exists photos_skov_select on public.photo_entries; drop policy if exists photos_skov_insert on public.photo_entries; drop policy if exists photos_skov_update on public.photo_entries; drop policy if exists photos_skov_guest_select on public.photo_entries;
create policy photos_skov_select on public.photo_entries for select using (kind = 'ks' and private.skov_member(project_id));
create policy photos_skov_insert on public.photo_entries for insert with check (kind = 'ks' and user_id = auth.uid() and company_id = (select private.my_company_id()) and private.skov_member(project_id));
create policy photos_skov_update on public.photo_entries for update using (kind = 'ks' and private.skov_member(project_id)) with check (kind = 'ks' and company_id = (select private.my_company_id()) and private.skov_member(project_id));
create policy photos_skov_guest_select on public.photo_entries for select using (kind = 'ks' and company_id = (select private.tilsyn_company_id()) and private.tilsyn_member(project_id));

-- Statusmelding (anmeld / ankomst / afsluttet) fra hovedentreprenør, driftsleder eller delt entreprenør + besked
create or replace function public.skov_report(p_project uuid, p_status text, p_date date default null, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); inf public.skov_info; pj public.projects; own boolean; sub boolean; subj text; body text; t uuid; ttl text; nm text;
begin
  if u is null then raise exception 'Du er ikke logget ind'; end if;
  select * into pj from public.projects where id = p_project;
  if pj.id is null then raise exception 'Afdelingen findes ikke'; end if;
  own := pj.company_id = (select private.my_company_id()) and (private.is_manager() or private.manages(p_project) or private.is_project_member(p_project) or private.skov_member(p_project));
  sub := private.shared_member(p_project);
  if not own and not sub then raise exception 'Ingen adgang til afdelingen'; end if;
  if p_status not in ('meldt','i_gang','afsluttet','kontrolleret') then raise exception 'Ukendt status'; end if;
  if p_status = 'kontrolleret' and not own then raise exception 'Kun Naturstyrelsen kan markere kontrolleret'; end if;
  select * into inf from public.skov_info where project_id = p_project;
  if inf.project_id is null then raise exception 'Afdelingen mangler skovoplysninger'; end if;
  update public.skov_info set status = p_status, updated_at = now(),
    anmeldt_at = case when p_status = 'meldt' then current_date else anmeldt_at end,
    ankomst_at = case when p_status = 'meldt' then coalesce(p_date, ankomst_at) when p_status = 'i_gang' then current_date else ankomst_at end,
    afsluttet_at = case when p_status = 'afsluttet' then current_date else afsluttet_at end
   where project_id = p_project;
  ttl := coalesce(nullif(pj.case_number, '') || ' – ', '') || pj.name;
  select full_name into nm from public.profiles where id = u;
  subj := case p_status when 'meldt' then 'Anmeldt: ' when 'i_gang' then 'Ankommet: ' when 'afsluttet' then 'Afsluttet: ' else 'Kontrolleret: ' end || ttl;
  body := case p_status when 'meldt' then 'Arbejdet er anmeldt.' || coalesce(' Forventet ankomst ' || to_char(p_date, 'DD.MM.YYYY') || '.', '')
                        when 'i_gang' then 'Entreprenøren er ankommet og har startet arbejdet.'
                        when 'afsluttet' then 'Arbejdet er afsluttet og klar til kontrol.' else 'Kontrollen er gennemført.' end
          || coalesce(E'\n' || nullif(btrim(p_note), ''), '') || E'\n– ' || coalesce(nm, '');
  insert into public.conv_threads (company_id, project_id, channel, audience, subject, created_by) values (pj.company_id, p_project, 'intern', 'projekt', left(subj, 200), u) returning id into t;
  perform private.conv_add_message(t, u, null, nm, 'tekst', left(body, 8000), '[]'::jsonb, 'app', null, null);
end $$;
revoke all on function public.skov_report(uuid, text, date, text) from public, anon; grant execute on function public.skov_report(uuid, text, date, text) to authenticated;

-- Entreprenørens firmanavn sættes på afdelingen, når koden bruges
create or replace function private.skov_set_entr() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.skov_info s set entreprenor = (select c.name from public.companies c where c.id = new.company_id)
   where s.project_id = new.project_id and coalesce(s.entreprenor, '') = '';
  return new;
end $$;
drop trigger if exists trg_skov_set_entr on public.project_companies;
create trigger trg_skov_set_entr after insert on public.project_companies for each row execute function private.skov_set_entr();
