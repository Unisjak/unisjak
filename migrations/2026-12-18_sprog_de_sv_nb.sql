-- Tysk, svensk og norsk som sprog i profilen (medarbejdernes skærme og invitationer)
alter table public.profiles drop constraint if exists profiles_lang_chk;
alter table public.profiles add constraint profiles_lang_chk check (lang = any (array['da', 'en', 'de', 'sv', 'nb', 'cs', 'pl', 'ro', 'lt', 'uk']));
