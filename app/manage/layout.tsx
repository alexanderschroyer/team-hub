import { ManageNavTabs } from "@/components/ManageNavTabs";
import { isStaffRole, requireSignedIn } from "@/lib/auth";

export default async function ManageLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireSignedIn();

  return (
    <div className="space-y-6">
      <ManageNavTabs isStaff={isStaffRole(profile.role)} isOwner={profile.role === "owner"} />
      {children}
    </div>
  );
}
