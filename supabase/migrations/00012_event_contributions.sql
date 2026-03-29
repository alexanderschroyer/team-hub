-- Tournament / event "bring list": staff-defined slots; one claim per slot (MVP).

CREATE TABLE public.event_contribution_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events (id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams (id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(trim(label)) > 0),
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_event_contribution_slots_event ON public.event_contribution_slots (event_id);
CREATE INDEX idx_event_contribution_slots_team ON public.event_contribution_slots (team_id);

CREATE TABLE public.event_contribution_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id uuid NOT NULL REFERENCES public.event_contribution_slots (id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events (id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams (id) ON DELETE CASCADE,
  claimed_by uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (slot_id)
);

CREATE INDEX idx_event_contribution_claims_event ON public.event_contribution_claims (event_id);
CREATE INDEX idx_event_contribution_claims_team ON public.event_contribution_claims (team_id);

CREATE OR REPLACE FUNCTION public.event_contribution_claim_set_scope()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  SELECT s.event_id, s.team_id INTO NEW.event_id, NEW.team_id
  FROM public.event_contribution_slots s
  WHERE s.id = NEW.slot_id;
  IF NEW.event_id IS NULL THEN
    RAISE EXCEPTION 'invalid contribution slot';
  END IF;
  NEW.claimed_by := auth.uid();
  RETURN NEW;
END;
$$;

CREATE TRIGGER tr_event_contribution_claims_scope
  BEFORE INSERT ON public.event_contribution_claims
  FOR EACH ROW
  EXECUTE FUNCTION public.event_contribution_claim_set_scope();

ALTER TABLE public.event_contribution_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_contribution_claims ENABLE ROW LEVEL SECURITY;

CREATE POLICY event_contribution_slots_select_staff ON public.event_contribution_slots FOR SELECT TO authenticated
  USING (public.is_staff_of_team(team_id));

CREATE POLICY event_contribution_slots_select_participant ON public.event_contribution_slots FOR SELECT TO authenticated
  USING (public.is_team_participant(team_id));

CREATE POLICY event_contribution_slots_staff_all ON public.event_contribution_slots FOR ALL TO authenticated
  USING (public.is_staff_of_team(team_id))
  WITH CHECK (
    public.is_staff_of_team(team_id)
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.team_id = team_id
    )
  );

CREATE POLICY event_contribution_claims_select_staff ON public.event_contribution_claims FOR SELECT TO authenticated
  USING (public.is_staff_of_team(team_id));

CREATE POLICY event_contribution_claims_select_participant ON public.event_contribution_claims FOR SELECT TO authenticated
  USING (public.is_team_participant(team_id));

CREATE POLICY event_contribution_claims_staff_all ON public.event_contribution_claims FOR ALL TO authenticated
  USING (public.is_staff_of_team(team_id))
  WITH CHECK (public.is_staff_of_team(team_id));

CREATE POLICY event_contribution_claims_insert_participant ON public.event_contribution_claims FOR INSERT TO authenticated
  WITH CHECK (
    claimed_by = auth.uid()
    AND public.is_team_participant(team_id)
  );

CREATE POLICY event_contribution_claims_delete_own ON public.event_contribution_claims FOR DELETE TO authenticated
  USING (claimed_by = auth.uid());

REVOKE ALL ON public.event_contribution_slots FROM PUBLIC;
REVOKE ALL ON public.event_contribution_claims FROM PUBLIC;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_contribution_slots TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.event_contribution_claims TO authenticated;
