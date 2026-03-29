-- S Ball: run in Supabase SQL editor (new project)

CREATE TYPE public.contact_quality AS ENUM (
  'soft_grounder','hard_grounder','line_drive','pop_up','deep_shot','power_hit'
);

CREATE TYPE public.play_result AS ENUM (
  'single','double','triple','home_run',
  'out_at_first','out_at_second','out_at_third','out_at_home',
  'caught_out','thrown_out_first','thrown_out_second','thrown_out_third','thrown_out_home'
);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text,
  role text NOT NULL DEFAULT 'parent' CHECK (role IN ('parent','staff')),
  phone_e164 text,
  notify_email boolean NOT NULL DEFAULT true,
  notify_sms boolean NOT NULL DEFAULT false,
  sms_opt_in_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.team_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_name text NOT NULL DEFAULT 'Our Team',
  logo_path text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.team_settings (team_name) VALUES ('S Ball');

CREATE TABLE public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  jersey_number text,
  bats text NOT NULL DEFAULT 'R' CHECK (bats IN ('L','R','S')),
  throws_hand text NOT NULL DEFAULT 'R' CHECK (throws_hand IN ('L','R')),
  positions text[] NOT NULL DEFAULT '{}',
  bio text NOT NULL DEFAULT '',
  photo_path text,
  sort_order int NOT NULL DEFAULT 0,
  invite_code text UNIQUE,
  is_archived boolean NOT NULL DEFAULT false
);

CREATE TABLE public.player_guardians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  relationship text NOT NULL DEFAULT 'parent',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (player_id, user_id)
);

CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  location text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'practice' CHECK (type IN ('game','practice','tournament','other')),
  notes text,
  opponent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES public.events (id) ON DELETE SET NULL,
  game_date date NOT NULL,
  opponent text,
  home_away text CHECK (home_away IN ('home','away','neutral')),
  our_score int,
  their_score int,
  season_label text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.plate_appearances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.games (id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  sequence int NOT NULL DEFAULT 0,
  inning int,
  contact_quality public.contact_quality,
  play_result public.play_result NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.team_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uploaded_by uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  mime_type text,
  kind text NOT NULL CHECK (kind IN ('image','video')),
  caption text,
  created_at timestamptz NOT NULL DEFAULT now(),
  moderation_status text NOT NULL DEFAULT 'approved' CHECK (moderation_status IN ('approved','pending','hidden'))
);

CREATE TABLE public.notification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES public.events (id) ON DELETE SET NULL,
  channel text NOT NULL,
  recipient_user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  payload_summary text
);

CREATE INDEX idx_players_invite ON public.players (invite_code) WHERE invite_code IS NOT NULL;
CREATE INDEX idx_events_start ON public.events (start_at);
CREATE INDEX idx_plate_appearances_game ON public.plate_appearances (game_id);
CREATE INDEX idx_plate_appearances_player ON public.plate_appearances (player_id);
CREATE INDEX idx_games_date ON public.games (game_date);
CREATE INDEX idx_games_season ON public.games (season_label);

CREATE OR REPLACE FUNCTION public.is_staff() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'staff');
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, role)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)), 'parent');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plate_appearances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_own_or_staff ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_staff());
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY team_settings_read_all ON public.team_settings FOR SELECT USING (true);
CREATE POLICY team_settings_staff_all ON public.team_settings FOR ALL
  USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY players_read_active_or_staff ON public.players FOR SELECT
  USING (NOT is_archived OR public.is_staff());
CREATE POLICY players_staff_write ON public.players FOR ALL
  USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY guardians_select_own_or_staff ON public.player_guardians FOR SELECT
  USING (user_id = auth.uid() OR public.is_staff());
CREATE POLICY guardians_insert_self ON public.player_guardians FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY guardians_staff_update ON public.player_guardians FOR UPDATE USING (public.is_staff());
CREATE POLICY guardians_staff_delete ON public.player_guardians FOR DELETE USING (public.is_staff());

CREATE POLICY events_read_all ON public.events FOR SELECT USING (true);
CREATE POLICY events_staff_write ON public.events FOR ALL
  USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY games_authenticated_read ON public.games FOR SELECT TO authenticated USING (true);
CREATE POLICY games_staff_write ON public.games FOR ALL
  USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY pa_authenticated_read ON public.plate_appearances FOR SELECT TO authenticated USING (true);
CREATE POLICY pa_staff_write ON public.plate_appearances FOR ALL
  USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY media_authenticated_read ON public.team_media FOR SELECT TO authenticated
  USING (moderation_status <> 'hidden' OR public.is_staff());
CREATE POLICY media_authenticated_insert ON public.team_media FOR INSERT TO authenticated
  WITH CHECK (uploaded_by = auth.uid());
CREATE POLICY media_staff_update ON public.team_media FOR UPDATE USING (public.is_staff());
CREATE POLICY media_staff_delete ON public.team_media FOR DELETE USING (public.is_staff());

CREATE POLICY notification_log_staff ON public.notification_log FOR ALL
  USING (public.is_staff()) WITH CHECK (public.is_staff());

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.team_settings TO anon, authenticated;
GRANT SELECT ON public.players TO anon, authenticated;
GRANT SELECT ON public.events TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.player_guardians TO authenticated;
GRANT INSERT ON public.player_guardians TO authenticated;
GRANT SELECT ON public.games TO authenticated;
GRANT SELECT ON public.plate_appearances TO authenticated;
GRANT SELECT, INSERT ON public.team_media TO authenticated;
GRANT ALL ON public.players TO authenticated;
GRANT ALL ON public.events TO authenticated;
GRANT ALL ON public.games TO authenticated;
GRANT ALL ON public.plate_appearances TO authenticated;
GRANT ALL ON public.team_media TO authenticated;
GRANT ALL ON public.notification_log TO authenticated;
