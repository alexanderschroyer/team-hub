import { redirect } from "next/navigation";
import { requireSignedIn } from "@/lib/auth";

export default async function ManageHome({ params }: { params: Promise<{ teamSlug: string }> }) {
  await requireSignedIn();
  const { teamSlug } = await params;
  redirect(`/t/${teamSlug}/manage/administration`);
}
