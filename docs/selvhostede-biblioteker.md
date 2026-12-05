# Selvhostede biblioteker (ingen eksterne servere)

Appen henter Leaflet, Supabase-klienten, ikoner (Font Awesome), shpjs og pdf.js fra `/vendor/...` og falder tilbage til CDN, hvis filerne mangler.
Netlify-udgivelsen her er en direkte filudgivelse (ingen build), så `/vendor` skal ligge i git.

Opret/opdatér mappen på en computer med net:

    npm install --ignore-scripts
    node scripts/vendor.mjs
    git add vendor && git commit -m "Selvhostede biblioteker" && git push

Mangler: Tailwind (bruges stadig fra cdn.tailwindcss.com; kræver et build-trin med Tailwind CLI og samme farveopsætning som i index.html) og libredwg (DWG-læser, hentes kun når en DWG-fil åbnes).
