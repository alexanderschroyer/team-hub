-- Run in Supabase Dashboard → SQL Editor if Team hub uploads fail with "Bucket not found".
-- Requires `public.is_team_participant()` (from migrations through `00006_chat_push_team_access.sql`) for the SELECT policy.
-- Safe to re-run (idempotent). For a full storage setup, prefer migrations/00007_storage_buckets.sql.

INSERT INTO storage.buckets (id, name, public)
VALUES ('team-gallery', 'team-gallery', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "sball_team_gallery_authenticated_insert" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_gallery_authenticated_select" ON storage.objects;

CREATE POLICY "sball_team_gallery_authenticated_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'team-gallery'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "sball_team_gallery_authenticated_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'team-gallery'
    AND public.is_team_participant()
  );
