import { createClient } from "@/lib/supabase/server";
import { requireSignedIn } from "@/lib/auth";
import { ManageAdministrationHome } from "@/components/manage/ManageAdministrationHome";
import {
  computeRecord,
  countGamesNeedingAttention,
  type GameForRecord,
} from "@/lib/manage-game-record";

export default async function ManageAdministrationPage() {
  const profile = await requireSignedIn();
  const supabase = await createClient();

  const [teamRes, gamesRes, guardiansRes] = await Promise.all([
    supabase.from("team_settings").select("team_name").limit(1).maybeSingle(),
    supabase.from("games").select("home_away, our_score, their_score").order("game_date", { ascending: false }),
    supabase.from("player_guardians").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const teamName = teamRes.data?.team_name?.trim() || "Team";
  const games = (gamesRes.data ?? []) as GameForRecord[];
  const record = computeRecord(games);
  const gamesNeedingAttention = countGamesNeedingAttention(games);
  const pendingGuardians = guardiansRes.count ?? 0;

  return (
    <ManageAdministrationHome
      teamName={teamName}
      isOwner={profile.role === "owner"}
      unlabeledVenueCompletedCount={record.unlabeledVenueCompletedCount}
      pendingGuardians={pendingGuardians}
      gamesNeedingAttention={gamesNeedingAttention}
    />
  );
}
