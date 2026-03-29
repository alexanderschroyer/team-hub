import { requireSignedIn } from "@/lib/auth";

export default async function ManageStaffLayout({ children }: { children: React.ReactNode }) {
  await requireSignedIn();
  return <>{children}</>;
}
