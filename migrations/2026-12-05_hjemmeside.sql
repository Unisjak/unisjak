-- UniSjak Hjemmeside: tilvalgsmodul (companies.modules.website = true)
create or replace function private.has_website(p_company uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select (modules->>'website') = 'true' from public.companies where id = p_company), false)
$$;

create table if not exists public.company_websites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null unique references public.companies(id) on delete cascade,
  subdomain text not null unique check (subdomain ~ '^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$' and subdomain not in ('www','app','api','mail','admin','hej','noreply','kalender','super','test','demo','hjemmeside','unisjak')),
  domain text unique check (domain is null or domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  domain_status text not null default 'ingen' check (domain_status in ('ingen','afventer','aktiv')),
  is_active boolean not null default false,
  plan_type text check (plan_type is null or plan_type in ('one_time_hosting','monthly_bundle')),
  template text not null default 'klassisk' check (template in ('klassisk','moderne','kompakt')),
  theme jsonb not null default '{"color":"#FF5500","font":"sans"}',
  sections jsonb not null default '{"ydelser":true,"referencer":true,"om":true,"kontakt":true}',
  trade text, headline text, about_text text,
  services jsonb not null default '[]',
  contact_phone text, contact_email text, cvr text, city text,
  logo_path text, hero_path text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint cw_len check (char_length(coalesce(headline,'')) <= 140 and char_length(coalesce(about_text,'')) <= 3000 and jsonb_typeof(services) = 'array' and jsonb_array_length(services) <= 12)
);
create table if not exists public.website_photos (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  source_entry_id uuid references public.photo_entries(id) on delete set null,
  public_path text not null,
  caption text check (char_length(coalesce(caption,'')) <= 200),
  category text check (char_length(coalesce(category,'')) <= 60),
  kind text not null default 'byggeplads' check (kind in ('byggeplads','upload')),
  published_at timestamptz not null default now(),
  published_by uuid
);
create index if not exists website_photos_company on public.website_photos (company_id, published_at desc);
create index if not exists website_photos_source on public.website_photos (source_entry_id) where source_entry_id is not null;
create table if not exists public.website_leads (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  phone text check (char_length(coalesce(phone,'')) <= 40),
  email text check (char_length(coalesce(email,'')) <= 160),
  message text not null check (char_length(message) between 1 and 3000),
  created_at timestamptz not null default now()
);
create index if not exists website_leads_company on public.website_leads (company_id, created_at desc);

alter table public.company_websites enable row level security;
alter table public.website_photos enable row level security;
alter table public.website_leads enable row level security;

create policy cw_select on public.company_websites for select to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager()) or (select private.is_superadmin()));
create policy cw_insert on public.company_websites for insert to authenticated with check (company_id = (select private.my_company_id()) and (select private.is_manager()) and private.has_website(company_id));
create policy cw_update on public.company_websites for update to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager()) and private.has_website(company_id)) with check (company_id = (select private.my_company_id()) and (select private.is_manager()) and private.has_website(company_id));
create policy wp_select on public.website_photos for select to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager()));
create policy wp_insert on public.website_photos for insert to authenticated with check (company_id = (select private.my_company_id()) and (select private.is_manager()) and private.has_website(company_id));
create policy wp_update on public.website_photos for update to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager())) with check (company_id = (select private.my_company_id()) and (select private.is_manager()));
create policy wp_delete on public.website_photos for delete to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager()));
create policy wl_select on public.website_leads for select to authenticated using (company_id = (select private.my_company_id()) and (select private.is_manager()));

create or replace function private.touch_cw() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists trg_cw_touch on public.company_websites;
create trigger trg_cw_touch before update on public.company_websites for each row execute function private.touch_cw();

-- Offentlig bøtte: kun billeder, kun én mappe pr. firma
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('website-photos', 'website-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
create policy website_photos_obj_select on storage.objects for select to authenticated using (bucket_id = 'website-photos' and (storage.foldername(name))[1] = (select private.my_company_id())::text);
create policy website_photos_obj_insert on storage.objects for insert to authenticated with check (bucket_id = 'website-photos' and (storage.foldername(name))[1] = (select private.my_company_id())::text and (select private.is_manager()) and private.has_website((select private.my_company_id())));
create policy website_photos_obj_delete on storage.objects for delete to authenticated using (bucket_id = 'website-photos' and (storage.foldername(name))[1] = (select private.my_company_id())::text and (select private.is_manager()));

-- Det offentlige udsnit: kun disse felter forlader databasen
create or replace function private.website_json(p_company uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', c.name, 'subdomain', w.subdomain, 'domain', w.domain, 'template', w.template, 'theme', w.theme, 'sections', w.sections,
    'trade', w.trade, 'headline', w.headline, 'about_text', w.about_text, 'services', w.services,
    'contact_phone', w.contact_phone, 'contact_email', w.contact_email, 'cvr', w.cvr, 'city', w.city,
    'logo_path', w.logo_path, 'hero_path', w.hero_path, 'active', w.is_active,
    'photos', coalesce((select jsonb_agg(jsonb_build_object('path', p.public_path, 'caption', p.caption, 'category', p.category) order by p.published_at desc) from public.website_photos p where p.company_id = w.company_id), '[]'::jsonb))
  from public.company_websites w join public.companies c on c.id = w.company_id where w.company_id = p_company
$$;
create or replace function public.website_public(p_sub text default null, p_domain text default null) returns jsonb language sql stable security definer set search_path = '' as $$
  select private.website_json(w.company_id) from public.company_websites w
  where w.is_active and private.has_website(w.company_id) and ((p_sub is not null and w.subdomain = lower(p_sub)) or (p_domain is not null and w.domain = lower(p_domain) and w.domain_status = 'aktiv')) limit 1
$$;
create or replace function public.website_preview() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select private.is_manager()) then return null; end if;
  return private.website_json((select private.my_company_id()));
end $$;
create or replace function public.website_lead_add(p_sub text, p_name text, p_phone text, p_email text, p_msg text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare w public.company_websites; n int; id uuid;
begin
  select * into w from public.company_websites where subdomain = lower(p_sub) and is_active and private.has_website(company_id);
  if w.id is null then raise exception 'ukendt side'; end if;
  select count(*) into n from public.website_leads where company_id = w.company_id and created_at > now() - interval '1 hour';
  if n >= 20 then raise exception 'limit'; end if;
  insert into public.website_leads (company_id, name, phone, email, message) values (w.company_id, left(p_name,120), left(p_phone,40), left(p_email,160), left(p_msg,3000)) returning website_leads.id into id;
  return jsonb_build_object('lead', id, 'to', w.contact_email, 'company', (select name from public.companies where id = w.company_id));
end $$;
revoke all on function public.website_public(text,text), public.website_preview(), public.website_lead_add(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.website_public(text,text) to anon, authenticated, service_role;
grant execute on function public.website_preview() to authenticated;
grant execute on function public.website_lead_add(text,text,text,text,text) to service_role;

-- Tabelrettigheder (RLS ovenfor begrænser til admin/mester i eget firma)
grant select, insert, update on public.company_websites to authenticated;
grant select, insert, update, delete on public.website_photos to authenticated;
grant select on public.website_leads to authenticated;
