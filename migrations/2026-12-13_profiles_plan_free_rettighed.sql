-- Admin skal kunne skrive plan_free (kolonne-rettighed) – kun admin må ændre den (guard i private.protect_profile)
grant update (plan_free) on public.profiles to authenticated;
-- protect_profile er udvidet med: "Kun admin kan vælge, hvem der vises som ledig" (se funktionen i databasen)
