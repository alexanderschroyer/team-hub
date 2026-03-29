-- Server-enforced gallery moderation; team-gallery uploads scoped to uploader folder; participants can read all objects.

ALTER TABLE public.team_media
  ALTER COLUMN moderation_status SET DEFAULT 'pending';

CREATE OR REPLACE FUNCTION public.team_media_before_insert_moderation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_staff() THEN
    IF NEW.moderation_status IS NULL OR NEW.moderation_status NOT IN ('approved', 'pending', 'hidden') THEN
      NEW.moderation_status := 'pending';
    END IF;
  ELSE
    NEW.moderation_status := 'pending';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS team_media_before_insert_moderation ON public.team_media;

CREATE TRIGGER team_media_before_insert_moderation
  BEFORE INSERT ON public.team_media
  FOR EACH ROW
  EXECUTE FUNCTION public.team_media_before_insert_moderation();

-- team-gallery: uploads only under auth.uid()/…; any team participant may read (signed URLs).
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
