-- Skov: overblik pr. entreprenør/distrikt/status
alter table public.skov_info add column if not exists entreprenor text, add column if not exists distrikt text, add column if not exists status text not null default 'planlagt', add column if not exists afsluttet_at date;
alter table public.skov_info drop constraint if exists skov_info_status_check;
alter table public.skov_info add constraint skov_info_status_check check (status in ('planlagt','meldt','i_gang','afsluttet','kontrolleret'));
create index if not exists skov_layers_kind on public.skov_layers(company_id, kind);
