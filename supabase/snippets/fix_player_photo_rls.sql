-- Fix roster photo uploads failing with "row-level security" for staff/owner accounts.
-- Run in Supabase → SQL Editor when migration 00003 or 00007 was skipped on this project.
-- Canonical sources: migrations/00003_owner_role_and_set_profile_role.sql, 00007_storage_buckets.sql

CREATE OR REPLACE FUNCTION public.is_staff() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('staff', 'owner')
  );
$$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('player-photos', 'player-photos', true)
ON CONFLICT (id) DO NOTHING;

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
