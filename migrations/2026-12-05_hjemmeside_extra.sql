-- Hjemmeside v2: ekstra indhold (hero-undertekst, FAQ, åbningstider, område) + skrifttype følger skabelonen som standard
alter table public.company_websites add column if not exists extra jsonb not null default '{}';
alter table public.company_websites drop constraint if exists cw_extra_len;
alter table public.company_websites add constraint cw_extra_len check (jsonb_typeof(extra) = 'object' and pg_column_size(extra) <= 12000);
alter table public.company_websites alter column theme set default '{"color":"#FF5500","font":"auto"}';
update public.company_websites set theme = jsonb_set(theme, '{font}', '"auto"') where theme->>'font' = 'sans';
create or replace function private.website_json(p_company uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', c.name, 'subdomain', w.subdomain, 'domain', w.domain, 'template', w.template, 'theme', w.theme, 'sections', w.sections,
    'trade', w.trade, 'headline', w.headline, 'about_text', w.about_text, 'services', w.services, 'extra', w.extra,
    'contact_phone', w.contact_phone, 'contact_email', w.contact_email, 'cvr', w.cvr, 'city', w.city,
    'logo_path', w.logo_path, 'hero_path', w.hero_path, 'active', w.is_active,
    'photos', coalesce((select jsonb_agg(jsonb_build_object('path', p.public_path, 'caption', p.caption, 'category', p.category) order by p.published_at desc) from public.website_photos p where p.company_id = w.company_id), '[]'::jsonb))
  from public.company_websites w join public.companies c on c.id = w.company_id where w.company_id = p_company
$$;
