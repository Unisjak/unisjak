-- Privat bucket til laboratoriebilag (Proctor-rapporter m.m.). Mappe = virksomhedens id.
-- Alle i virksomheden kan læse; kun admin kan uploade og slette. Metadata ligger i companies.compaction_materials[].files = [{path, name}].
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lab-files', 'lab-files', false, 15728640, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy lab_files_select on storage.objects for select
  using (bucket_id = 'lab-files' and (storage.foldername(name))[1] = (select private.my_company_id())::text);
create policy lab_files_insert on storage.objects for insert
  with check (bucket_id = 'lab-files' and (storage.foldername(name))[1] = (select private.my_company_id())::text and (select private.is_admin()));
create policy lab_files_delete on storage.objects for delete
  using (bucket_id = 'lab-files' and (storage.foldername(name))[1] = (select private.my_company_id())::text and (select private.is_admin()));
