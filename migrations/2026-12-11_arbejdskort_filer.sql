alter table public.work_cards add column if not exists files jsonb not null default '[]'::jsonb;
alter table public.work_cards add column if not exists edited_at timestamptz;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('work-card-files', 'work-card-files', false, 12582912, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists wcf_mgr_all on storage.objects;
create policy wcf_mgr_all on storage.objects for all to authenticated
  using (bucket_id = 'work-card-files' and (storage.foldername(name))[1] = (select private.my_company_id())::text and ((select private.is_manager()) or (select private.wh_mgr())))
  with check (bucket_id = 'work-card-files' and (storage.foldername(name))[1] = (select private.my_company_id())::text and ((select private.is_manager()) or (select private.wh_mgr())));
drop policy if exists wcf_own_select on storage.objects;
create policy wcf_own_select on storage.objects for select to authenticated
  using (bucket_id = 'work-card-files' and exists (select 1 from public.work_cards c where c.id::text = (storage.foldername(name))[2] and c.user_id = (select auth.uid())));
