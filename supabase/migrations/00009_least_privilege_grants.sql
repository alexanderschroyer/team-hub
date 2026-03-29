-- Replace broad GRANT ALL on app tables with explicit DML grants (RLS remains the gate).

REVOKE ALL ON public.players FROM authenticated;
REVOKE ALL ON public.events FROM authenticated;
REVOKE ALL ON public.games FROM authenticated;
REVOKE ALL ON public.plate_appearances FROM authenticated;
REVOKE ALL ON public.team_media FROM authenticated;
REVOKE ALL ON public.notification_log FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.players TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.games TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plate_appearances TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_media TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_log TO authenticated;
