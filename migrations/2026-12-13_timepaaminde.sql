-- Påmindelse om at taste timer (push). Standard: til, kl. 16 dansk tid. Styres af admin.
alter table public.companies add column if not exists time_remind boolean not null default true;
alter table public.companies add column if not exists time_remind_hour smallint not null default 16 check (time_remind_hour between 0 and 23);
