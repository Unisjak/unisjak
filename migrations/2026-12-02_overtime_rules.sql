-- Overarbejde: ugens normtid og antal timer med 50 % (admin slår til under lønperiode-indstillinger)
alter table public.companies add column if not exists overtime_rules jsonb;
