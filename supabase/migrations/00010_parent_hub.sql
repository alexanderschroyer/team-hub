-- Next-up fields, roster photo consent, per-user calendar token, RSVPs, team documents.

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS arrival_offset_minutes integer,
  ADD COLUMN IF NOT EXISTS what_to_bring text;

COMMENT ON COLUMN public.events.arrival_offset_minutes IS 'Minutes before start_at to arrive (e.g. 30 = arrive 30 min early).';
COMMENT ON COLUMN public.events.what_to_bring IS 'Short checklist for families (cleats, water, jersey color, etc.).';

ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS roster_photo_consent text NOT NULL DEFAULT 'opt_in'
    CHECK (roster_photo_consent IN ('unset', 'opt_in', 'opt_out'));

COMMENT ON COLUMN public.players.roster_photo_consent IS 'unset: treat like opt_in for UX; opt_out: hide jersey photo from non-staff roster.';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS calendar_feed_token uuid UNIQUE;

CREATE INDEX IF NOT EXISTS idx_profiles_calendar_feed_token
  ON public.profiles (calendar_feed_token)
  WHERE calendar_feed_token IS NOT NULL;

CREATE TABLE public.event_rsvps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events (id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('in', 'out', 'maybe')),
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, player_id)
);

CREATE INDEX idx_event_rsvps_event ON public.event_rsvps (event_id);
CREATE INDEX idx_event_rsvps_player ON public.event_rsvps (player_id);

CREATE TABLE public.team_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  storage_path text NOT NULL,
  staff_only boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_team_documents_sort ON public.team_documents (sort_order, created_at DESC);

ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY event_rsvps_select_staff ON public.event_rsvps FOR SELECT TO authenticated
  USING (public.is_staff());

CREATE POLICY event_rsvps_select_guardian ON public.event_rsvps FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.player_guardians g
      WHERE g.player_id = event_rsvps.player_id
        AND g.user_id = auth.uid()
        AND g.status = 'approved'
    )
  );

CREATE POLICY event_rsvps_staff_all ON public.event_rsvps FOR ALL TO authenticated
  USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY event_rsvps_guardian_insert ON public.event_rsvps FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.player_guardians g
      WHERE g.player_id = event_rsvps.player_id
        AND g.user_id = auth.uid()
        AND g.status = 'approved'
    )
    AND updated_by = auth.uid()
  );

CREATE POLICY event_rsvps_guardian_update ON public.event_rsvps FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.player_guardians g
      WHERE g.player_id = event_rsvps.player_id
        AND g.user_id = auth.uid()
        AND g.status = 'approved'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.player_guardians g
      WHERE g.player_id = event_rsvps.player_id
        AND g.user_id = auth.uid()
        AND g.status = 'approved'
    )
    AND updated_by = auth.uid()
  );

CREATE POLICY team_documents_select_participant ON public.team_documents FOR SELECT TO authenticated
  USING (
    public.is_team_participant()
    AND (public.is_staff() OR staff_only = false)
  );

CREATE POLICY team_documents_staff_write ON public.team_documents FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());

CREATE POLICY team_documents_staff_update ON public.team_documents FOR UPDATE TO authenticated
  USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY team_documents_staff_delete ON public.team_documents FOR DELETE TO authenticated
  USING (public.is_staff());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_rsvps TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_documents TO authenticated;

INSERT INTO storage.buckets (id, name, public)
VALUES ('team-documents', 'team-documents', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "sball_team_documents_staff_insert" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_documents_staff_update" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_documents_staff_delete" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_documents_authenticated_select" ON storage.objects;

CREATE POLICY "sball_team_documents_staff_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'team-documents' AND public.is_staff());

CREATE POLICY "sball_team_documents_staff_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'team-documents' AND public.is_staff())
  WITH CHECK (bucket_id = 'team-documents' AND public.is_staff());

CREATE POLICY "sball_team_documents_staff_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'team-documents' AND public.is_staff());

CREATE POLICY "sball_team_documents_authenticated_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'team-documents' AND public.is_team_participant());
