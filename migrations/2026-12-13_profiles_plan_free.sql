alter table public.profiles add column if not exists plan_free boolean not null default true;
comment on column public.profiles.plan_free is 'Vis personen på listen Ledige i Planlægning og Hvem er hvor (false = fx kontor, formand)';
