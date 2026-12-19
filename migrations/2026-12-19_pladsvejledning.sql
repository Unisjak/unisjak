-- Pladsvejledning til byggepladser (fase 1): QR-kode ved indkørslen → chaufføren (uden login) vælger sprog, kvitterer for
-- sikkerhedsreglerne og ser, hvor han skal køre hen (meterstation, pin, foto). Ankomst og "læsset af" giver dokumenteret ventetid.
-- Helt adskilt fra KS-kort/områder. Kun admin og pladsens valgte medarbejdere (site_gates.members) kan se og redigere.
-- Al offentlig adgang går gennem funktionen /.netlify/functions/gate (service-nøgle, hastighedsbegrænset) – ingen anon-adgang til tabellerne.

create table if not exists public.site_gates (
  project_id uuid primary key references public.projects(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  active boolean not null default true,
  note text check (note is null or char_length(note) <= 600),             -- pladsens egne regler/bemærkninger (vises som skrevet)
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 30),
  validity_days int not null default 180 check (validity_days between 1 and 730),
  members uuid[] not null default '{}' check (cardinality(members) <= 30),   -- valgte medarbejdere (fx sjakbajs): kun de + admin ser og redigerer – og får besked ved ankomst
  created_at timestamptz not null default now()
);

create table if not exists public.site_points (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null default 'aflaes' check (kind in ('aflaes', 'indkorsel', 'vent', 'vaegt', 'info')),   -- info = vigtigt sted på ruten (fx "drej til højre ved st. 12.380")
  name text not null check (char_length(name) between 1 and 80),
  station text check (station is null or char_length(station) <= 20),     -- meterstation, fx "12.450"
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  photo_path text check (photo_path is null or char_length(photo_path) <= 300),
  note text check (note is null or char_length(note) <= 300),
  via jsonb check (via is null or (jsonb_typeof(via) = 'array' and jsonb_array_length(via) <= 3)),         -- op til 3 punkter Google Maps skal køre igennem frem til indkørslen
  route jsonb check (route is null or (jsonb_typeof(route) = 'array' and jsonb_array_length(route) <= 500)), -- den tegnede rute inde på arbejdsområdet frem til punktet
  active boolean not null default true,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists site_points_project on public.site_points (project_id);

create table if not exists public.site_checkins (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  point_id uuid references public.site_points(id) on delete set null,
  driver_name text not null check (char_length(driver_name) between 1 and 80),
  phone text check (phone is null or char_length(phone) <= 30),
  plate text check (plate is null or char_length(plate) <= 20),
  carrier text check (carrier is null or char_length(carrier) <= 80),
  cargo text check (cargo is null or char_length(cargo) <= 120),
  lang text check (lang is null or char_length(lang) <= 5),
  signature text check (signature is null or char_length(signature) <= 90000),   -- underskrift (PNG data-URL) når reglerne kvitteres
  signed_at timestamptz,
  safety_until timestamptz,
  status text not null default 'ankommet' check (status in ('ankommet', 'aflaesset', 'afvist')),
  arrived_at timestamptz not null default now(),
  done_at timestamptz,
  secret text not null default replace(gen_random_uuid()::text, '-', '')
);
create index if not exists site_checkins_day on public.site_checkins (project_id, arrived_at desc);
create index if not exists site_checkins_phone on public.site_checkins (project_id, phone);

alter table public.site_gates enable row level security;
alter table public.site_points enable row level security;
alter table public.site_checkins enable row level security;

create or replace function private.site_member(p_project uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.site_gates g where g.project_id = p_project and g.company_id = (select private.my_company_id())
    and ((select private.is_admin()) or (select auth.uid()) = any(g.members)));
$$;
revoke all on function private.site_member(uuid) from public, anon;
grant execute on function private.site_member(uuid) to authenticated;

drop policy if exists site_gates_read on public.site_gates;
create policy site_gates_read on public.site_gates for select to authenticated
  using (company_id = (select private.my_company_id()) and ((select private.is_admin()) or (select auth.uid()) = any(members)));
drop policy if exists site_gates_admin on public.site_gates;
create policy site_gates_admin on public.site_gates for all to authenticated      -- kun admin opretter pladsen og vælger medarbejderne
  using (company_id = (select private.my_company_id()) and (select private.is_admin()))
  with check (company_id = (select private.my_company_id()) and (select private.is_admin())
    and exists (select 1 from public.projects p where p.id = site_gates.project_id and p.company_id = (select private.my_company_id())));
drop policy if exists site_gates_member on public.site_gates;
create policy site_gates_member on public.site_gates for update to authenticated   -- valgte medarbejdere må rette note/telefon (ikke medlemslisten – se trigger)
  using (company_id = (select private.my_company_id()) and (select auth.uid()) = any(members))
  with check (company_id = (select private.my_company_id()) and (select auth.uid()) = any(members));
create or replace function private.site_gates_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if not coalesce((select private.is_admin()), false) and (new.members is distinct from old.members or new.token is distinct from old.token or new.project_id is distinct from old.project_id or new.company_id is distinct from old.company_id) then
    raise exception 'Kun admin kan vælge medarbejdere og ny QR-kode';
  end if;
  return new;
end $$;
drop trigger if exists site_gates_guard on public.site_gates;
create trigger site_gates_guard before update on public.site_gates for each row execute function private.site_gates_guard();

drop policy if exists site_points_rw on public.site_points;
create policy site_points_rw on public.site_points for all to authenticated
  using (company_id = (select private.my_company_id()) and private.site_member(project_id))
  with check (company_id = (select private.my_company_id()) and private.site_member(project_id));
drop policy if exists site_checkins_read on public.site_checkins;
create policy site_checkins_read on public.site_checkins for select to authenticated
  using (company_id = (select private.my_company_id()) and private.site_member(project_id));

revoke all on public.site_gates, public.site_points, public.site_checkins from anon;
grant select, insert, update, delete on public.site_gates, public.site_points to authenticated;
grant select (id, project_id, company_id, point_id, driver_name, phone, plate, carrier, cargo, lang, signature, signed_at, safety_until, status, arrived_at, done_at) on public.site_checkins to authenticated;   -- ikke "secret"

-- fotos af indkørsel/aflæsningssted: offentlige (chaufføren har intet login), uforudsigelige stier: <firma>/<sag>/<uuid>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-photos', 'site-photos', true, 2097152, array['image/jpeg'])
on conflict (id) do nothing;
drop policy if exists site_photos_ins on storage.objects;
create policy site_photos_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'site-photos' and (storage.foldername(name))[1] = (select private.my_company_id())::text and private.site_member(((storage.foldername(name))[2])::uuid));
drop policy if exists site_photos_del on storage.objects;
create policy site_photos_del on storage.objects for delete to authenticated
  using (bucket_id = 'site-photos' and (storage.foldername(name))[1] = (select private.my_company_id())::text and private.site_member(((storage.foldername(name))[2])::uuid));
