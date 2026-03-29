"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth";

export async function setProfileRole(formData: FormData) {
  const owner = await requireOwner();
  if (!owner) redirect("/login");

  const rawId = (formData.get("user_id") as string)?.trim();
  const newRole = formData.get("role") as string;
  if (!rawId || (newRole !== "parent" && newRole !== "staff")) {
    redirect("/manage/staff?err=invalid");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_profile_role", {
    target_id: rawId,
    new_role: newRole,
  });

  if (error) {
    redirect(`/manage/staff?err=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/manage/staff");
  revalidatePath("/manage/administration");
  redirect("/manage/staff?saved=1");
}
