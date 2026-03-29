-- Storage buckets used by the app (team logo, roster photos, gallery).
-- Run via Supabase migrations, or paste into SQL Editor if not using the CLI.

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('team-assets', 'team-assets', true),
  ('player-photos', 'player-photos', true),
  ('team-gallery', 'team-gallery', false)
ON CONFLICT (id) DO NOTHING;

-- team-assets: public reads (Header logo URL); staff writes only
DROP POLICY IF EXISTS "sball_team_assets_staff_insert" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_assets_staff_update" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_assets_staff_delete" ON storage.objects;

CREATE POLICY "sball_team_assets_staff_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'team-assets' AND public.is_staff());

CREATE POLICY "sball_team_assets_staff_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'team-assets' AND public.is_staff())
  WITH CHECK (bucket_id = 'team-assets' AND public.is_staff());

CREATE POLICY "sball_team_assets_staff_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'team-assets' AND public.is_staff());

-- player-photos: public reads (roster); staff writes (upsert)
DROP POLICY IF EXISTS "sball_player_photos_staff_insert" ON storage.objects;
DROP POLICY IF EXISTS "sball_player_photos_staff_update" ON storage.objects;
DROP POLICY IF EXISTS "sball_player_photos_staff_delete" ON storage.objects;

CREATE POLICY "sball_player_photos_staff_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'player-photos' AND public.is_staff());

CREATE POLICY "sball_player_photos_staff_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'player-photos' AND public.is_staff())
  WITH CHECK (bucket_id = 'player-photos' AND public.is_staff());

CREATE POLICY "sball_player_photos_staff_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'player-photos' AND public.is_staff());

-- team-gallery: private bucket; signed URLs + client uploads for authenticated users
DROP POLICY IF EXISTS "sball_team_gallery_authenticated_insert" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_gallery_authenticated_select" ON storage.objects;

CREATE POLICY "sball_team_gallery_authenticated_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'team-gallery');

CREATE POLICY "sball_team_gallery_authenticated_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'team-gallery');
