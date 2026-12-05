# Hjemmeside-modulet – parkeret (2026-12-05)

Slået fra i appen med `WEB_FEATURE = false` i index.html (søg efter `WEB_FEATURE`). Sæt til `true` for at tænde den igen.
Alt er bevaret: koden (HJEMMESIDE-blokken i index.html), `netlify/functions/site.mjs`, tabellerne `company_websites` og `website_photos`, bøtten `website-photos` og superadmin-modulet `website`.
Den offentlige visning via site.mjs er ikke ændret.

## Hvorfor
Ikke konkurrencedygtig mod one.com m.fl. på design, og ikke noget vi kan tage betaling for i den nuværende form.

## Idé til senere: "Firmaside" i stedet for hjemmesidebygger
- Én fast, gennemarbejdet skabelon (ikke fri opbygning).
- Indhold hentes fra data, kunden allerede har i UniSjak: CVR-oplysninger (firmanavn, adresse, telefon), ydelser, billeder og referencer fra afsluttede sager (kun efter kundens eget valg), kontaktformular der lander som ny kunde i Kunder.
- Medfølger Udvidet-pakken uden ekstra pris, som fastholdelse – ikke som separat produkt.
- Wildcard-DNS `*.unisjak.dk` → Netlify er stadig ikke sat op til subdomæner.
