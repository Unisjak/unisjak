-- Kort/tegninger synlige for begge parter, godkendt lukker automatisk, deling af PDF'er (applied as sag_links_maps_docs_autoclose)
create or replace function private.link_map_ok(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sag_links l where l.status = 'active' and (
      (l.project_a::text = (storage.foldername(p_name))[2] and l.company_b = private.my_company_id())
   or (l.project_b::text = (storage.foldername(p_name))[2] and l.company_a = private.my_company_id()))) $$;
create policy site_maps_obj_link_select on storage.objects for select to authenticated using (bucket_id = 'site-maps' and private.link_map_ok(name));
-- link_maps(p_project): returnerer den forbundne sags kort (_ext = virksomhedens navn)
-- link_set_state: 'godkendt' lukker punktet (safety_closed_at / dev_closed_at) med note "Godkendt af <virksomhed>"
-- trg_link_reopen_sync: når ejeren genåbner, sættes delingen tilbage til 'delt'
-- link-docs bucket + link_docs + link_doc_add() + link_docs_list(): rapporter/PDF'er kan deles på forbindelsen
-- (fuld SQL ligger i Supabase-migrationen sag_links_maps_docs_autoclose)
