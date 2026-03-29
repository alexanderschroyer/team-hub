-- Multi-league / multi-team: leagues, teams, team_members, team_id on tenant tables,
-- tenant-scoped RLS, storage path rules (team-prefixed paths + legacy paths).

-- ---------------------------------------------------------------------------
-- 1. Core tables
-- ---------------------------------------------------------------------------

CREATE TABLE public.leagues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id uuid REFERENCES public.leagues (id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_teams_league ON public.teams (league_id);

CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('staff', 'owner')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, user_id)
);

CREATE INDEX idx_team_members_user ON public.team_members (user_id);
CREATE INDEX idx_team_members_team ON public.team_members (team_id);

-- ---------------------------------------------------------------------------
-- 2. team_settings: one row per team
-- ---------------------------------------------------------------------------

ALTER TABLE public.team_settings
  ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams (id) ON DELETE CASCADE;

-- ---------------------------------------------------------------------------
-- 3. Tenant columns (nullable until backfill)
-- ---------------------------------------------------------------------------

ALTER TABLE public.players ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams (id) ON DELETE CASCADE;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams (id) ON DELETE CASCADE;
ALTER TABLE public.games ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams (id) ON DELETE CASCADE;
ALTER TABLE public.team_media ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams (id) ON DELETE CASCADE;
ALTER TABLE public.notification_log ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams (id) ON DELETE SET NULL;
ALTER TABLE public.team_chat_messages ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams (id) ON DELETE CASCADE;
ALTER TABLE public.event_rsvps ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams (id) ON DELETE CASCADE;
ALTER TABLE public.team_documents ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams (id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_players_team ON public.players (team_id);
CREATE INDEX IF NOT EXISTS idx_events_team ON public.events (team_id);
CREATE INDEX IF NOT EXISTS idx_games_team ON public.games (team_id);
CREATE INDEX IF NOT EXISTS idx_team_media_team ON public.team_media (team_id);
CREATE INDEX IF NOT EXISTS idx_notification_log_team ON public.notification_log (team_id);
CREATE INDEX IF NOT EXISTS idx_team_chat_team ON public.team_chat_messages (team_id);
CREATE INDEX IF NOT EXISTS idx_event_rsvps_team ON public.event_rsvps (team_id);
CREATE INDEX IF NOT EXISTS idx_team_documents_team ON public.team_documents (team_id);

-- ---------------------------------------------------------------------------
-- 4. Seed default league + team and backfill
-- ---------------------------------------------------------------------------

INSERT INTO public.leagues (name, slug) VALUES ('Default league', 'default')
ON CONFLICT (slug) DO NOTHING;

DO $$
DECLARE
  lid uuid;
  tid uuid;
BEGIN
  SELECT id INTO lid FROM public.leagues WHERE slug = 'default' LIMIT 1;
  INSERT INTO public.teams (league_id, slug) VALUES (lid, 's-ball')
  ON CONFLICT (slug) DO NOTHING;
  SELECT id INTO tid FROM public.teams WHERE slug = 's-ball' LIMIT 1;

  UPDATE public.team_settings SET team_id = tid WHERE team_id IS NULL AND EXISTS (SELECT 1 FROM public.teams WHERE id = tid);
  UPDATE public.players SET team_id = tid WHERE team_id IS NULL;
  UPDATE public.events SET team_id = tid WHERE team_id IS NULL;
  UPDATE public.games SET team_id = tid WHERE team_id IS NULL;
  UPDATE public.team_media SET team_id = tid WHERE team_id IS NULL;
  UPDATE public.notification_log SET team_id = tid WHERE team_id IS NULL;
  UPDATE public.team_chat_messages SET team_id = tid WHERE team_id IS NULL;
  UPDATE public.event_rsvps SET team_id = (SELECT e.team_id FROM public.events e WHERE e.id = event_rsvps.event_id) WHERE team_id IS NULL;
  UPDATE public.team_documents SET team_id = tid WHERE team_id IS NULL;

  UPDATE public.games g
  SET team_id = e.team_id
  FROM public.events e
  WHERE g.event_id = e.id AND g.team_id IS DISTINCT FROM e.team_id;

  UPDATE public.team_chat_messages m
  SET team_id = tm.team_id
  FROM public.team_media tm
  WHERE m.team_media_id = tm.id AND m.team_id IS NULL AND tm.team_id IS NOT NULL;
END $$;

UPDATE public.team_chat_messages SET team_id = (SELECT id FROM public.teams WHERE slug = 's-ball' LIMIT 1) WHERE team_id IS NULL;

ALTER TABLE public.team_settings ALTER COLUMN team_id SET NOT NULL;
ALTER TABLE public.team_settings ADD CONSTRAINT team_settings_team_id_key UNIQUE (team_id);

ALTER TABLE public.players ALTER COLUMN team_id SET NOT NULL;
ALTER TABLE public.events ALTER COLUMN team_id SET NOT NULL;
ALTER TABLE public.games ALTER COLUMN team_id SET NOT NULL;
ALTER TABLE public.team_media ALTER COLUMN team_id SET NOT NULL;
ALTER TABLE public.team_chat_messages ALTER COLUMN team_id SET NOT NULL;
ALTER TABLE public.event_rsvps ALTER COLUMN team_id SET NOT NULL;
ALTER TABLE public.team_documents ALTER COLUMN team_id SET NOT NULL;

-- ---------------------------------------------------------------------------
-- 5. Staff / owner membership from existing profiles (per default team)
-- ---------------------------------------------------------------------------

INSERT INTO public.team_members (team_id, user_id, role)
SELECT t.id, p.id,
  CASE WHEN p.role = 'owner' THEN 'owner' ELSE 'staff' END
FROM public.profiles p
CROSS JOIN (SELECT id FROM public.teams WHERE slug = 's-ball' LIMIT 1) t
WHERE p.role IN ('staff', 'owner')
ON CONFLICT (team_id, user_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 6. Security helper functions
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_staff_of_team(tid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_members tm
    WHERE tm.user_id = auth.uid() AND tm.team_id = tid AND tm.role IN ('staff', 'owner')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_members tm
    WHERE tm.user_id = auth.uid() AND tm.role IN ('staff', 'owner')
  );
$$;

-- Must drop every policy that still calls is_team_participant() (no-arg) before replacing the function.
DROP POLICY IF EXISTS team_chat_select_participant ON public.team_chat_messages;
DROP POLICY IF EXISTS team_chat_insert_participant ON public.team_chat_messages;
DROP POLICY IF EXISTS media_participant_read ON public.team_media;
DROP POLICY IF EXISTS media_participant_insert ON public.team_media;
DROP POLICY IF EXISTS team_documents_select_participant ON public.team_documents;
DROP POLICY IF EXISTS "sball_team_gallery_authenticated_select" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_documents_authenticated_select" ON storage.objects;

DROP FUNCTION IF EXISTS public.is_team_participant();

CREATE OR REPLACE FUNCTION public.is_team_participant(p_team_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_staff_of_team(p_team_id)
  OR EXISTS (
    SELECT 1
    FROM public.player_guardians pg
    JOIN public.players pl ON pl.id = pg.player_id AND pl.team_id = p_team_id
    WHERE pg.user_id = auth.uid() AND pg.status = 'approved'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_team_participant(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff_of_team(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- 7. team_media moderation trigger (per-team staff)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.team_media_before_insert_moderation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_staff_of_team(NEW.team_id) THEN
    IF NEW.moderation_status IS NULL OR NEW.moderation_status NOT IN ('approved', 'pending', 'hidden') THEN
      NEW.moderation_status := 'pending';
    END IF;
  ELSE
    NEW.moderation_status := 'pending';
  END IF;
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. Drop existing RLS policies (recreate with team scope)
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS profiles_select_own_or_staff ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
DROP POLICY IF EXISTS team_settings_read_all ON public.team_settings;
DROP POLICY IF EXISTS team_settings_staff_all ON public.team_settings;
DROP POLICY IF EXISTS players_read_active_or_staff ON public.players;
DROP POLICY IF EXISTS players_staff_write ON public.players;
DROP POLICY IF EXISTS guardians_select_own_or_staff ON public.player_guardians;
DROP POLICY IF EXISTS guardians_insert_self ON public.player_guardians;
DROP POLICY IF EXISTS guardians_staff_update ON public.player_guardians;
DROP POLICY IF EXISTS guardians_staff_delete ON public.player_guardians;
DROP POLICY IF EXISTS events_read_all ON public.events;
DROP POLICY IF EXISTS events_staff_write ON public.events;
DROP POLICY IF EXISTS games_authenticated_read ON public.games;
DROP POLICY IF EXISTS games_staff_write ON public.games;
DROP POLICY IF EXISTS pa_authenticated_read ON public.plate_appearances;
DROP POLICY IF EXISTS pa_staff_write ON public.plate_appearances;
DROP POLICY IF EXISTS media_participant_read ON public.team_media;
DROP POLICY IF EXISTS media_participant_insert ON public.team_media;
DROP POLICY IF EXISTS media_staff_update ON public.team_media;
DROP POLICY IF EXISTS media_staff_delete ON public.team_media;
DROP POLICY IF EXISTS notification_log_staff ON public.notification_log;
DROP POLICY IF EXISTS team_chat_select_participant ON public.team_chat_messages;
DROP POLICY IF EXISTS team_chat_insert_participant ON public.team_chat_messages;
DROP POLICY IF EXISTS team_chat_delete_own_or_staff ON public.team_chat_messages;
DROP POLICY IF EXISTS event_rsvps_select_staff ON public.event_rsvps;
DROP POLICY IF EXISTS event_rsvps_select_guardian ON public.event_rsvps;
DROP POLICY IF EXISTS event_rsvps_staff_all ON public.event_rsvps;
DROP POLICY IF EXISTS event_rsvps_guardian_insert ON public.event_rsvps;
DROP POLICY IF EXISTS event_rsvps_guardian_update ON public.event_rsvps;
DROP POLICY IF EXISTS team_documents_select_participant ON public.team_documents;
DROP POLICY IF EXISTS team_documents_staff_write ON public.team_documents;
DROP POLICY IF EXISTS team_documents_staff_update ON public.team_documents;
DROP POLICY IF EXISTS team_documents_staff_delete ON public.team_documents;

-- leagues + teams + team_members RLS
ALTER TABLE public.leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY leagues_select_all ON public.leagues FOR SELECT USING (true);

CREATE POLICY teams_select_all ON public.teams FOR SELECT USING (true);

CREATE POLICY team_members_select ON public.team_members FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.team_id = team_members.team_id AND tm.user_id = auth.uid() AND tm.role IN ('staff', 'owner')
    )
  );

CREATE POLICY team_members_staff_insert ON public.team_members FOR INSERT TO authenticated
  WITH CHECK (
    public.is_owner()
    OR public.is_staff_of_team(team_id)
  );

CREATE POLICY team_members_staff_update ON public.team_members FOR UPDATE TO authenticated
  USING (public.is_owner() OR public.is_staff_of_team(team_id))
  WITH CHECK (public.is_owner() OR public.is_staff_of_team(team_id));

CREATE POLICY team_members_staff_delete ON public.team_members FOR DELETE TO authenticated
  USING (public.is_owner() OR public.is_staff_of_team(team_id));

GRANT SELECT ON public.leagues TO anon, authenticated;
GRANT SELECT ON public.teams TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_members TO authenticated;

-- profiles
CREATE POLICY profiles_select_scoped ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.is_owner()
    OR EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.user_id = auth.uid() AND tm.role IN ('staff', 'owner')
        AND (
          EXISTS (
            SELECT 1 FROM public.team_members tm2
            WHERE tm2.team_id = tm.team_id AND tm2.user_id = profiles.id
          )
          OR EXISTS (
            SELECT 1 FROM public.player_guardians pg
            JOIN public.players pl ON pl.id = pg.player_id AND pl.team_id = tm.team_id
            WHERE pg.user_id = profiles.id
          )
        )
    )
  );

CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- team_settings (per team)
CREATE POLICY team_settings_select_participant ON public.team_settings FOR SELECT TO authenticated
  USING (public.is_team_participant(team_id));

CREATE POLICY team_settings_select_anon ON public.team_settings FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.teams t
      WHERE t.id = team_settings.team_id AND t.is_public
    )
  );

CREATE POLICY team_settings_staff_all ON public.team_settings FOR ALL TO authenticated
  USING (public.is_staff_of_team(team_id)) WITH CHECK (public.is_staff_of_team(team_id));

-- players
CREATE POLICY players_select ON public.players FOR SELECT TO authenticated
  USING (
    public.is_staff_of_team(team_id)
    OR (NOT is_archived AND public.is_team_participant(team_id))
  );

CREATE POLICY players_staff_write ON public.players FOR ALL TO authenticated
  USING (public.is_staff_of_team(team_id)) WITH CHECK (public.is_staff_of_team(team_id));

-- player_guardians
CREATE POLICY guardians_select ON public.player_guardians FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.players pl
      WHERE pl.id = player_guardians.player_id AND public.is_staff_of_team(pl.team_id)
    )
  );

CREATE POLICY guardians_insert_self ON public.player_guardians FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY guardians_staff_update ON public.player_guardians FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.players pl
      WHERE pl.id = player_guardians.player_id AND public.is_staff_of_team(pl.team_id)
    )
  );

CREATE POLICY guardians_staff_delete ON public.player_guardians FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.players pl
      WHERE pl.id = player_guardians.player_id AND public.is_staff_of_team(pl.team_id)
    )
  );

-- events
CREATE POLICY events_select ON public.events FOR SELECT TO authenticated
  USING (public.is_team_participant(team_id));

CREATE POLICY events_staff_write ON public.events FOR ALL TO authenticated
  USING (public.is_staff_of_team(team_id)) WITH CHECK (public.is_staff_of_team(team_id));

-- games
CREATE POLICY games_select ON public.games FOR SELECT TO authenticated
  USING (public.is_team_participant(team_id));

CREATE POLICY games_staff_write ON public.games FOR ALL TO authenticated
  USING (public.is_staff_of_team(team_id)) WITH CHECK (public.is_staff_of_team(team_id));

-- plate_appearances (via game.team_id)
CREATE POLICY pa_select ON public.plate_appearances FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.games g
      WHERE g.id = plate_appearances.game_id AND public.is_team_participant(g.team_id)
    )
  );

CREATE POLICY pa_staff_write ON public.plate_appearances FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.games g
      WHERE g.id = plate_appearances.game_id AND public.is_staff_of_team(g.team_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.games g
      WHERE g.id = plate_appearances.game_id AND public.is_staff_of_team(g.team_id)
    )
  );

-- team_media
CREATE POLICY media_participant_read ON public.team_media FOR SELECT TO authenticated
  USING (
    public.is_team_participant(team_id)
    AND (moderation_status <> 'hidden' OR public.is_staff_of_team(team_id))
  );

CREATE POLICY media_participant_insert ON public.team_media FOR INSERT TO authenticated
  WITH CHECK (
    public.is_team_participant(team_id) AND uploaded_by = auth.uid()
  );

CREATE POLICY media_staff_update ON public.team_media FOR UPDATE TO authenticated
  USING (public.is_staff_of_team(team_id)) WITH CHECK (public.is_staff_of_team(team_id));

CREATE POLICY media_staff_delete ON public.team_media FOR DELETE TO authenticated
  USING (public.is_staff_of_team(team_id));

-- notification_log
CREATE POLICY notification_log_staff ON public.notification_log FOR ALL TO authenticated
  USING (
    team_id IS NULL OR public.is_staff_of_team(team_id)
  )
  WITH CHECK (
    team_id IS NULL OR public.is_staff_of_team(team_id)
  );

-- team_chat
CREATE POLICY team_chat_select ON public.team_chat_messages FOR SELECT TO authenticated
  USING (public.is_team_participant(team_id));

CREATE POLICY team_chat_insert ON public.team_chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    public.is_team_participant(team_id)
    AND (
      team_media_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.team_media m
        WHERE m.id = team_media_id
          AND m.team_id = team_id
          AND (m.moderation_status <> 'hidden' OR public.is_staff_of_team(m.team_id))
      )
    )
  );

CREATE POLICY team_chat_delete ON public.team_chat_messages FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_staff_of_team(team_id));

-- event_rsvps
CREATE POLICY event_rsvps_select_staff ON public.event_rsvps FOR SELECT TO authenticated
  USING (public.is_staff_of_team(team_id));

CREATE POLICY event_rsvps_select_guardian ON public.event_rsvps FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.player_guardians g
      JOIN public.players pl ON pl.id = g.player_id AND pl.team_id = event_rsvps.team_id
      WHERE g.player_id = event_rsvps.player_id
        AND g.user_id = auth.uid()
        AND g.status = 'approved'
    )
  );

CREATE POLICY event_rsvps_staff_all ON public.event_rsvps FOR ALL TO authenticated
  USING (public.is_staff_of_team(team_id)) WITH CHECK (public.is_staff_of_team(team_id));

CREATE POLICY event_rsvps_guardian_insert ON public.event_rsvps FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.player_guardians g
      WHERE g.player_id = event_rsvps.player_id
        AND g.user_id = auth.uid()
        AND g.status = 'approved'
    )
    AND updated_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_rsvps.event_id AND e.team_id = event_rsvps.team_id
    )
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

-- team_documents
CREATE POLICY team_documents_select ON public.team_documents FOR SELECT TO authenticated
  USING (
    public.is_team_participant(team_id)
    AND (public.is_staff_of_team(team_id) OR staff_only = false)
  );

CREATE POLICY team_documents_staff_insert ON public.team_documents FOR INSERT TO authenticated
  WITH CHECK (public.is_staff_of_team(team_id));

CREATE POLICY team_documents_staff_update ON public.team_documents FOR UPDATE TO authenticated
  USING (public.is_staff_of_team(team_id)) WITH CHECK (public.is_staff_of_team(team_id));

CREATE POLICY team_documents_staff_delete ON public.team_documents FOR DELETE TO authenticated
  USING (public.is_staff_of_team(team_id));

-- ---------------------------------------------------------------------------
-- 9. Anon: roster/schedule/settings no longer readable without service role
-- ---------------------------------------------------------------------------

REVOKE SELECT ON public.players FROM anon;
REVOKE SELECT ON public.events FROM anon;
REVOKE SELECT ON public.team_settings FROM anon;

-- ---------------------------------------------------------------------------
-- 10. Storage policies (team-prefixed paths + legacy)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.storage_first_segment(name text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT NULLIF(split_part(name, '/', 1), '');
$$;

CREATE OR REPLACE FUNCTION public.storage_is_uuid(seg text) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT seg ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
$$;

DROP POLICY IF EXISTS "sball_team_assets_staff_insert" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_assets_staff_update" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_assets_staff_delete" ON storage.objects;
DROP POLICY IF EXISTS "sball_player_photos_staff_insert" ON storage.objects;
DROP POLICY IF EXISTS "sball_player_photos_staff_update" ON storage.objects;
DROP POLICY IF EXISTS "sball_player_photos_staff_delete" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_gallery_authenticated_insert" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_gallery_authenticated_select" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_documents_staff_insert" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_documents_staff_update" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_documents_staff_delete" ON storage.objects;
DROP POLICY IF EXISTS "sball_team_documents_authenticated_select" ON storage.objects;

-- team-assets: {team_id}/... or legacy flat path (any team staff)
CREATE POLICY "sball_team_assets_staff_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'team-assets'
    AND (
      (public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  );

CREATE POLICY "sball_team_assets_staff_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'team-assets'
    AND (
      (public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  )
  WITH CHECK (
    bucket_id = 'team-assets'
    AND (
      (public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  );

CREATE POLICY "sball_team_assets_staff_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'team-assets'
    AND (
      (public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  );

-- player-photos: {team_id}/{filename} or legacy {playerId}.ext
CREATE POLICY "sball_player_photos_staff_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'player-photos'
    AND (
      (position('/' in name) > 0
        AND public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  );

CREATE POLICY "sball_player_photos_staff_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'player-photos'
    AND (
      (position('/' in name) > 0
        AND public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  )
  WITH CHECK (
    bucket_id = 'player-photos'
    AND (
      (position('/' in name) > 0
        AND public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  );

CREATE POLICY "sball_player_photos_staff_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'player-photos'
    AND (
      (position('/' in name) > 0
        AND public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  );

-- team-gallery: legacy {user_id}/file or {team_id}/{user_id}/file
CREATE POLICY "sball_team_gallery_authenticated_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'team-gallery'
    AND (
      (
        position('/' in name) > 0
        AND split_part(name, '/', 2) = auth.uid()::text
        AND public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_team_participant(public.storage_first_segment(name)::uuid)
      )
      OR (
        public.storage_first_segment(name) = auth.uid()::text
        AND split_part(name, '/', 2) <> ''
        AND public.is_team_participant((SELECT id FROM public.teams WHERE slug = 's-ball' LIMIT 1))
      )
    )
  );

CREATE POLICY "sball_team_gallery_authenticated_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'team-gallery'
    AND (
      (
        public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_team_participant(public.storage_first_segment(name)::uuid)
      )
      OR public.is_team_participant((SELECT id FROM public.teams WHERE slug = 's-ball' LIMIT 1))
    )
  );

-- team-documents
CREATE POLICY "sball_team_documents_staff_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'team-documents'
    AND (
      (public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  );

CREATE POLICY "sball_team_documents_staff_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'team-documents'
    AND (
      (public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  )
  WITH CHECK (
    bucket_id = 'team-documents'
    AND (
      (public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  );

CREATE POLICY "sball_team_documents_staff_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'team-documents'
    AND (
      (public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_staff_of_team(public.storage_first_segment(name)::uuid))
      OR (position('/' in name) = 0 AND public.is_staff())
    )
  );

CREATE POLICY "sball_team_documents_authenticated_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'team-documents'
    AND (
      (
        public.storage_is_uuid(public.storage_first_segment(name))
        AND public.is_team_participant(public.storage_first_segment(name)::uuid)
      )
      OR public.is_team_participant((SELECT id FROM public.teams WHERE slug = 's-ball' LIMIT 1))
    )
  );
