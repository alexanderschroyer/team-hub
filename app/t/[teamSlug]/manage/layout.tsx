import { ManageNavTabs } from "@/components/ManageNavTabs";
import { requireStaffForTeamSlug, isStaffOfTeam } from "@/lib/team-server";

export default async function ManageLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ teamSlug: string }>;
}) {
  const { teamSlug } = await params;
  const { profile, team } = await requireStaffForTeamSlug(teamSlug);
  const teamStaff = await isStaffOfTeam(profile.id, team.id);
  const showStaffNav = teamStaff || profile.role === "owner";
  const base = `/t/${teamSlug}`;

  return (
    <div className="space-y-6">
      <ManageNavTabs
        teamBasePath={base}
        isStaff={showStaffNav}
        isOwner={profile.role === "owner"}
      />
      {children}
    </div>
  );
}
