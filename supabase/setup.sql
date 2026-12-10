-- Einrichtung der Supabase-Datenbank für das Schiess-Journal.
-- Im Supabase Dashboard unter "SQL Editor" ausführen.

-- ---------- Storage-Bucket für die Fotos der Scheiben ----------
insert into storage.buckets (id, name, public)
values ('scheiben', 'scheiben', true)
on conflict (id) do nothing;

create policy "Scheiben lesen" on storage.objects
  for select to anon, authenticated using (bucket_id = 'scheiben');

create policy "Scheiben hochladen" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'scheiben');

create policy "Scheiben loeschen" on storage.objects
  for delete to anon, authenticated using (bucket_id = 'scheiben');
