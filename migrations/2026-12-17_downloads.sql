-- Offentlig mappe til programmer brugerne kan hente (UniTegn til Windows).
-- Hentes altid via unisjak.dk/download (videresendes), så brugerne kun ser unisjak.dk.
-- Ingen skrive-regler: kun GitHub-bygget (med service-nøglen) kan lægge filer op.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('downloads', 'downloads', true, 104857600, array['application/octet-stream', 'application/x-msdownload', 'application/vnd.microsoft.portable-executable', 'application/json'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
