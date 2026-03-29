"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaffForTeamSlug } from "@/lib/team-server";

export async function setGuardianStatus(teamSlug: string, formData: FormData) {
  await requireStaffForTeamSlug(teamSlug);
  const id = formData.get("id") as string;
  const status = formData.get("status") as string;
  const base = `/t/${teamSlug}`;
  if (!id || (status !== "approved" && status !== "pending")) redirect(`${base}/manage/guardians`);
  const supabase = await createClient();
  await supabase.from("player_guardians").update({ status }).eq("id", id);
  revalidatePath(`${base}/manage/guardians`);
  revalidatePath(`${base}/manage/administration`);
  revalidatePath("/account");
  redirect(`${base}/manage/guardians`);
}
