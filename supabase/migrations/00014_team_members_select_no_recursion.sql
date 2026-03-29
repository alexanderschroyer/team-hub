-- team_members_select used EXISTS (SELECT ... FROM team_members), which re-evaluated
-- the same policy and caused: infinite recursion detected in policy for relation "team_members".
DROP POLICY IF EXISTS team_members_select ON public.team_members;
CREATE POLICY team_members_select ON public.team_members FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_staff_of_team(team_id)
  );
