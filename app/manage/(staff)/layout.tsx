import { redirect } from "next/navigation";
import { isStaffRole, requireSignedIn } from "@/lib/auth";

export default async function ManageStaffLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireSignedIn();
  if (!isStaffRole(profile.role)) redirect("/manage");
  return <>{children}</>;
}
