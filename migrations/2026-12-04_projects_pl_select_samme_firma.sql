-- Lukker hul: manages() er sand for enhver admin, så projects_pl_select lod en admin læse andre firmaers sager. Nu kun eget firma.
drop policy if exists projects_pl_select on public.projects;
create policy projects_pl_select on public.projects for select to authenticated
  using ((company_id = (select private.my_company_id()) and private.manages(id)) or (created_by = auth.uid() and private.is_pl() and company_id = (select private.my_company_id())));
