-- Entreprenør (delt sag) må opdatere/lukke punkter, han er ansvarlig for
drop policy if exists photos_shared_assignee_update on public.photo_entries;
create policy photos_shared_assignee_update on public.photo_entries for update
  using (kind = 'ks' and private.shared_member(project_id) and auth.uid() = any(case_assignees))
  with check (kind = 'ks' and private.shared_member(project_id) and private.proj_in_company(project_id, company_id));
