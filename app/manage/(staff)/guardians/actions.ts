"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";

export async function setGuardianStatus(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const id = formData.get("id") as string;
  const status = formData.get("status") as string;
  if (!id || (status !== "approved" && status !== "pending")) redirect("/manage/guardians");
  const supabase = await createClient();
  await supabase.from("player_guardians").update({ status }).eq("id", id);
  revalidatePath("/manage/guardians");
  revalidatePath("/manage/administration");
  revalidatePath("/account");
  redirect("/manage/guardians");
}
