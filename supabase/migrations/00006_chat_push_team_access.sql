-- Team chat, Web Push subscriptions, notify_push; tighten gallery to approved guardians + staff.

CREATE OR REPLACE FUNCTION public.is_team_participant() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_staff()
  OR EXISTS (
    SELECT 1 FROM public.player_guardians
    WHERE user_id = auth.uid() AND status = 'approved'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_team_participant() TO authenticated;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notify_push boolean NOT NULL DEFAULT false;

CREATE TABLE public.team_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  author_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  author_display_name text NOT NULL DEFAULT 'Member',
  body text NOT NULL,
  team_media_id uuid REFERENCES public.team_media (id) ON DELETE SET NULL,
  CONSTRAINT team_chat_body_len CHECK (char_length(body) <= 2000)
);

CREATE INDEX idx_team_chat_created ON public.team_chat_messages (created_at DESC);
CREATE INDEX idx_team_chat_media ON public.team_chat_messages (team_media_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.team_chat_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.author_id := auth.uid();
  SELECT COALESCE(NULLIF(trim(display_name), ''), 'Member') INTO NEW.author_display_name
  FROM public.profiles WHERE id = NEW.author_id;
  IF NEW.author_display_name IS NULL THEN
    NEW.author_display_name := 'Member';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER team_chat_before_insert
  BEFORE INSERT ON public.team_chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.team_chat_before_insert();

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (endpoint)
);

CREATE INDEX idx_push_subscriptions_user ON public.push_subscriptions (user_id);

ALTER TABLE public.team_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY team_chat_select_participant ON public.team_chat_messages FOR SELECT TO authenticated
  USING (public.is_team_participant());

CREATE POLICY team_chat_insert_participant ON public.team_chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    public.is_team_participant()
    AND (
      team_media_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.team_media m
        WHERE m.id = team_media_id
          AND (m.moderation_status <> 'hidden' OR public.is_staff())
      )
    )
  );

CREATE POLICY team_chat_delete_own_or_staff ON public.team_chat_messages FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_staff());

CREATE POLICY push_subscriptions_select_own ON public.push_subscriptions FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY push_subscriptions_insert_own ON public.push_subscriptions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY push_subscriptions_update_own ON public.push_subscriptions FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY push_subscriptions_delete_own ON public.push_subscriptions FOR DELETE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS media_authenticated_read ON public.team_media;
DROP POLICY IF EXISTS media_authenticated_insert ON public.team_media;

CREATE POLICY media_participant_read ON public.team_media FOR SELECT TO authenticated
  USING (
    public.is_team_participant()
    AND (moderation_status <> 'hidden' OR public.is_staff())
  );

CREATE POLICY media_participant_insert ON public.team_media FOR INSERT TO authenticated
  WITH CHECK (public.is_team_participant() AND uploaded_by = auth.uid());

GRANT SELECT, INSERT, DELETE ON public.team_chat_messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.team_chat_messages;
