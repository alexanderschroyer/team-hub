import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireSignedIn } from "@/lib/auth";
import { ManageAdministrationHome } from "@/components/manage/ManageAdministrationHome";
import {
  computeRecord,
  countGamesNeedingAttention,
  type GameForRecord,
} from "@/lib/manage-game-record";
import { getTeamBySlugPublic } from "@/lib/team-server";

export default async function ManageAdministrationPage({
  params,
}: {
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  const profile = await requireSignedIn();
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const supabase = await createClient();

  const { data: pendingPlayers } = await supabase.from("players").select("id").eq("team_id", team.id);
  const playerIds = (pendingPlayers ?? []).map((p) => (p as { id: string }).id);

  const [teamRes, gamesRes, guardiansRes] = await Promise.all([
    supabase.from("team_settings").select("team_name").eq("team_id", team.id).maybeSingle(),
    supabase
      .from("games")
      .select("home_away, our_score, their_score")
      .eq("team_id", team.id)
      .order("game_date", { ascending: false }),
    playerIds.length
      ? supabase
          .from("player_guardians")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
          .in("player_id", playerIds)
      : Promise.resolve({ count: 0 }),
  ]);

  const teamName = teamRes.data?.team_name?.trim() || "Team";
  const games = (gamesRes.data ?? []) as GameForRecord[];
  const record = computeRecord(games);
  const gamesNeedingAttention = countGamesNeedingAttention(games);
  const pendingGuardians = guardiansRes.count ?? 0;

  return (
    <ManageAdministrationHome
      teamBasePath={`/t/${teamSlug}`}
      teamName={teamName}
      isOwner={profile.role === "owner"}
      unlabeledVenueCompletedCount={record.unlabeledVenueCompletedCount}
      pendingGuardians={pendingGuardians}
      gamesNeedingAttention={gamesNeedingAttention}
    />
  );
}
