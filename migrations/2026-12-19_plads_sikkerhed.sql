-- Pladsvejledning: hver plads vælger sin hastighed og sit påbudte udstyr (vises på chaufførens sprog),
-- og pladsens egne regler, navne og vejledninger oversættes automatisk (cache i "tr", skrives kun af funktionen gate).
alter table public.site_gates add column if not exists speed_kmh int not null default 10 check (speed_kmh between 5 and 50);
alter table public.site_gates add column if not exists ppe text[] not null default '{vest3,helmet,shoes}'
  check (cardinality(ppe) <= 8 and ppe <@ array['vest3', 'helmet', 'shoes', 'glasses', 'gloves', 'hearing', 'mask']::text[]);
alter table public.site_gates add column if not exists tr jsonb check (tr is null or (jsonb_typeof(tr) = 'object' and pg_column_size(tr) < 200000));
revoke update on public.site_gates from authenticated;
grant update (active, note, contact_phone, validity_days, members, token, speed_kmh, ppe) on public.site_gates to authenticated;   -- ikke "tr"
