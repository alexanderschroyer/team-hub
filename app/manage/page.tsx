import { createClient } from "@/lib/supabase/server";
import { isStaffRole, requireSignedIn } from "@/lib/auth";
import { ManageDashboard } from "@/components/ManageDashboard";
import { computeRecord, type GameForRecord } from "@/lib/manage-game-record";

export default async function ManageHome() {
  const profile = await requireSignedIn();
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [teamRes, gamesRes, eventsRes, playersRes] = await Promise.all([
    supabase.from("team_settings").select("team_name").limit(1).maybeSingle(),
    supabase
      .from("games")
      .select("home_away, our_score, their_score")
      .order("game_date", { ascending: false }),
    supabase
      .from("events")
      .select("id, title, start_at, location, type")
      .gte("start_at", nowIso)
      .order("start_at", { ascending: true })
      .limit(4),
    supabase.from("players").select("id", { count: "exact", head: true }).eq("is_archived", false),
  ]);

  const teamName = teamRes.data?.team_name?.trim() || "Team";
  const games = (gamesRes.data ?? []) as GameForRecord[];
  const record = computeRecord(games);
  const rosterCount = playersRes.count ?? 0;
  const upcomingEvents = eventsRes.data ?? [];

  return (
    <ManageDashboard
      teamName={teamName}
      isStaff={isStaffRole(profile.role)}
      record={record}
      upcomingEvents={upcomingEvents}
      rosterCount={rosterCount}
    />
  );
}
