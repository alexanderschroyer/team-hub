"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";

export async function setGalleryModeration(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const id = formData.get("id") as string;
  const status = formData.get("status") as string;
  if (!id || !["approved", "pending", "hidden"].includes(status)) redirect("/gallery");
  const supabase = await createClient();
  await supabase.from("team_media").update({ moderation_status: status }).eq("id", id);
  revalidatePath("/gallery");
  redirect("/gallery");
}
