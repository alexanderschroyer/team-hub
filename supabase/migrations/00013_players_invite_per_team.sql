-- Per-team invite codes; RPC to resolve code for guardian linking (direct SELECT is blocked by RLS for new users).

ALTER TABLE public.players DROP CONSTRAINT IF EXISTS players_invite_code_key;

DROP INDEX IF EXISTS idx_players_invite;

CREATE UNIQUE INDEX idx_players_team_invite_unique
  ON public.players (team_id, invite_code)
  WHERE invite_code IS NOT NULL;

CREATE INDEX idx_players_invite_code_lookup ON public.players (invite_code)
  WHERE invite_code IS NOT NULL;

CREATE OR REPLACE FUNCTION public.resolve_guardian_invite(p_code text, p_team_slug text)
RETURNS TABLE (player_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id AS player_id
  FROM public.players p
  INNER JOIN public.teams t ON t.id = p.team_id
  WHERE p.invite_code IS NOT NULL
    AND p.invite_code = nullif(trim(p_code), '')
    AND p.is_archived = false
    AND (
      nullif(trim(p_team_slug), '') IS NULL
      OR t.slug = trim(p_team_slug)
    );
$$;

REVOKE ALL ON FUNCTION public.resolve_guardian_invite(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_guardian_invite(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_guardian_invite(text, text) TO service_role;
