"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaffForTeamSlug } from "@/lib/team-server";

export async function setGalleryModeration(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const id = formData.get("id") as string;
  const status = formData.get("status") as string;
  const base = `/t/${teamSlug}`;
  if (!id || !["approved", "pending", "hidden"].includes(status)) redirect(`${base}/gallery`);
  const supabase = await createClient();
  await supabase.from("team_media").update({ moderation_status: status }).eq("id", id).eq("team_id", team.id);
  revalidatePath(`${base}/gallery`);
  redirect(`${base}/gallery`);
}
