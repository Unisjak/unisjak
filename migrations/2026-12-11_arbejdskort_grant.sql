-- Arbejdskort: tabel-rettigheder for loggede brugere (RLS styrer rækkerne)
grant select, insert, update, delete on public.work_cards to authenticated;
revoke all on public.work_cards from anon;
