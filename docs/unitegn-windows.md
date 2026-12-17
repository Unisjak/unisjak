# UniTegn til Windows

Brugerne henter programmet på **https://unisjak.dk/download** – de ser kun unisjak.dk.

- **Bygges** automatisk af GitHub (`.github/workflows/unitegn-windows.yml`), når noget i `desktop/` ændres (eller manuelt: Actions → UniTegn til Windows → Run workflow).
- **Lægges op** i Supabase-mappen `downloads` (`UniTegn-Setup.exe` + `unitegn-version.json`). Kræver GitHub-secret `SUPABASE_SERVICE_ROLE_KEY` (samme værdi som i Netlify).
- **Hentes** via unisjak.dk: `/download` (side), `/download/UniTegn-Setup.exe` og `/download/version.json` videresendes til Supabase af Netlify (`netlify.toml`) og Cloudflare-workeren.
- **Ny version:** hæv `version` i `desktop/src-tauri/tauri.conf.json` og push. Programmet viser selv "Ny version" i UniTegn.

Programmet viser altid den nyeste UniTegn fra unisjak.dk, så det skal kun opdateres, når selve programmet ændres.
Dobbeltklik på DWG/DXF/DGN åbner filen i UniTegn. Programmet kan kun læse de filer, man selv har åbnet.

Mangler: kodesignering (fjerner Windows' blå advarsel) – kræver certifikat i virksomhedens navn.
