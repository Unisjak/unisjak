-- Leads fra Google Places + CVR: ekstra felter på crm_accounts (genbruger kunde-/lead-tabellen og godkendelseskøen agent_queue)
alter table public.crm_accounts
  add column if not exists website text,
  add column if not exists phone text,
  add column if not exists address text,
  add column if not exists industry_code text,
  add column if not exists employees text,
  add column if not exists ad_protected boolean not null default false,
  add column if not exists specialties text[] not null default '{}',
  add column if not exists place_id text,
  add column if not exists lead_channel text not null default 'mail';
alter table public.crm_accounts drop constraint if exists crm_accounts_lead_channel_check;
alter table public.crm_accounts add constraint crm_accounts_lead_channel_check check (lead_channel in ('mail','phone_only'));
create unique index if not exists crm_accounts_place_id_key on public.crm_accounts (place_id) where place_id is not null;
create index if not exists crm_accounts_lead_channel_idx on public.crm_accounts (lead_channel) where stage = 'lead';
