import { ManageDashboard } from "@/components/ManageDashboard";
import type { ContributionsBundle } from "@/lib/event-contributions-data";
import { fetchContributionsForEventIds } from "@/lib/event-contributions-data";
import { requireSignedIn } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getManageDashboardData } from "@/lib/manage-dashboard-data";
import { getTeamBySlugPublic, isStaffOfTeam } from "@/lib/team-server";

export default async function DashboardPage({ params }: { params: Promise<{ teamSlug: string }> }) {
  const { teamSlug } = await params;
  const profile = await requireSignedIn();
  const team = await getTeamBySlugPublic(teamSlug);
  const isStaff =
    !!team &&
    (profile.role === "owner" || (await isStaffOfTeam(profile.id, team.id)));
  const { teamName, record, upcomingEvents, rosterCount } = await getManageDashboardData(teamSlug);

  let contributionsBundle: ContributionsBundle = { slotsByEventId: {}, claimDisplayBySlotId: {} };
  let teamParticipant = false;
  if (team && upcomingEvents.length > 0) {
    const supabase = await createClient();
    const { data: isP } = await supabase.rpc("is_team_participant", { p_team_id: team.id });
    teamParticipant = !!isP;
    if (isP) {
      contributionsBundle = await fetchContributionsForEventIds(
        supabase,
        upcomingEvents.map((e) => e.id),
      );
    }
  }

  return (
    <ManageDashboard
      teamBasePath={`/t/${teamSlug}`}
      teamName={teamName}
      teamSlug={teamSlug}
      isStaff={isStaff}
      record={record}
      upcomingEvents={upcomingEvents}
      rosterCount={rosterCount}
      contributionsBundle={contributionsBundle}
      currentUserId={profile.id}
      teamParticipant={teamParticipant}
    />
  );
}
