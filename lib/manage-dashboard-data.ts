import { createClient } from "@/lib/supabase/server";
import { computeRecord, type ComputedRecord, type GameForRecord } from "@/lib/manage-game-record";
import { getTeamBySlugPublic } from "@/lib/team-server";

export type DashboardUpcomingEvent = {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  location: string;
  type: string;
  notes: string | null;
  arrival_offset_minutes: number | null;
  what_to_bring: string | null;
};

export type ManageDashboardData = {
  teamName: string;
  record: ComputedRecord;
  upcomingEvents: DashboardUpcomingEvent[];
  rosterCount: number;
};

export async function getManageDashboardData(teamSlug: string): Promise<ManageDashboardData> {
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) {
    return {
      teamName: "Team",
      record: computeRecord([]),
      upcomingEvents: [],
      rosterCount: 0,
    };
  }
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const teamId = team.id;

  const [teamRes, gamesRes, eventsRes, playersRes] = await Promise.all([
    supabase.from("team_settings").select("team_name").eq("team_id", teamId).maybeSingle(),
    supabase
      .from("games")
      .select("home_away, our_score, their_score")
      .eq("team_id", teamId)
      .order("game_date", { ascending: false }),
    supabase
      .from("events")
      .select(
        "id, title, start_at, end_at, location, type, notes, arrival_offset_minutes, what_to_bring",
      )
      .eq("team_id", teamId)
      .gte("start_at", nowIso)
      .order("start_at", { ascending: true })
      .limit(4),
    supabase
      .from("players")
      .select("id", { count: "exact", head: true })
      .eq("team_id", teamId)
      .eq("is_archived", false),
  ]);

  const teamName = teamRes.data?.team_name?.trim() || "Team";
  const games = (gamesRes.data ?? []) as GameForRecord[];
  const record = computeRecord(games);
  const rosterCount = playersRes.count ?? 0;
  const upcomingEvents = (eventsRes.data ?? []) as DashboardUpcomingEvent[];

  return { teamName, record, upcomingEvents, rosterCount };
}
