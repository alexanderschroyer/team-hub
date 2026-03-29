"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth";
import { getTeamBySlugPublic } from "@/lib/team-server";

export async function setProfileRole(teamSlug: string, formData: FormData) {
  const owner = await requireOwner();
  if (!owner) redirect("/login");

  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) redirect("/login");

  const rawId = (formData.get("user_id") as string)?.trim();
  const newRole = formData.get("role") as string;
  const base = `/t/${teamSlug}`;
  if (!rawId || (newRole !== "parent" && newRole !== "staff")) {
    redirect(`${base}/manage/staff?err=invalid`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_profile_role", {
    target_id: rawId,
    new_role: newRole,
  });

  if (error) {
    redirect(`${base}/manage/staff?err=${encodeURIComponent(error.message)}`);
  }

  if (newRole === "staff") {
    await supabase.from("team_members").upsert(
      { team_id: team.id, user_id: rawId, role: "staff" },
      { onConflict: "team_id,user_id" },
    );
  } else {
    await supabase.from("team_members").delete().eq("team_id", team.id).eq("user_id", rawId);
  }

  revalidatePath(`${base}/manage/staff`);
  revalidatePath(`${base}/manage/administration`);
  redirect(`${base}/manage/staff?saved=1`);
}
