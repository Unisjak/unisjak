# Selvhostede biblioteker (ingen eksterne servere)

Appen henter Leaflet, Supabase-klienten, ikoner (Font Awesome), shpjs og pdf.js fra `/vendor/...` og falder tilbage til CDN, hvis filerne mangler.
Netlify-udgivelsen her er en direkte filudgivelse (ingen build), så `/vendor` skal ligge i git.

Opret/opdatér mappen på en computer med net:

    npm install --ignore-scripts
    node scripts/vendor.mjs
    git add vendor && git commit -m "Selvhostede biblioteker" && git push

Tailwind (Play-build v3.4.17) ligger allerede i vendor/tailwind og er selvhostet. Mangler: libredwg (DWG-læser, hentes kun når en DWG-fil åbnes).
