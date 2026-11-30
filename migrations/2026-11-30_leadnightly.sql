-- Nat-agent der finder nye håndværkerfirmaer i CVR. Slået FRA som standard; slås til under Regler.
alter table public.crm_rules drop constraint if exists crm_rules_key_check;
alter table public.crm_rules add constraint crm_rules_key_check check (key = any (array['welcome','help','inactive','trial','upsell','leadnightly']));
insert into public.crm_rules (key, name, enabled)
values ('leadnightly', 'Find nye kunder i CVR hver nat (udkast i Godkend)', false)
on conflict (key) do nothing;
