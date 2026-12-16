-- UniTegn: store underlæg (DWG/DXF/DGN, komprimeret) ligger i storage i stedet for i selve rækken
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('unitegn', 'unitegn', false, 31457280, array['application/gzip', 'application/octet-stream'])
on conflict (id) do nothing;
create policy unitegn_obj_select on storage.objects for select to authenticated
  using (bucket_id = 'unitegn' and (storage.foldername(name))[1] = (select private.my_company_id())::text
         and ((select private.is_manager()) or private.is_project_member(((storage.foldername(name))[2])::uuid)));
create policy unitegn_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'unitegn' and (storage.foldername(name))[1] = (select private.my_company_id())::text and (select private.is_manager()));
create policy unitegn_obj_update on storage.objects for update to authenticated
  using (bucket_id = 'unitegn' and (storage.foldername(name))[1] = (select private.my_company_id())::text and (select private.is_manager()));
create policy unitegn_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'unitegn' and (storage.foldername(name))[1] = (select private.my_company_id())::text and (select private.is_manager()));
-- Samtidig redigering: send besked til alle åbne tegninger, når en række ændres
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tegninger') then
    alter publication supabase_realtime add table public.tegninger;
  end if;
end $$;
