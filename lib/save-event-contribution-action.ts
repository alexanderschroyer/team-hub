"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { DEFAULT_TEAM_SLUG } from "@/lib/team-defaults";

export async function claimContributionSlot(slotId: string, teamSlug?: string) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "sign_in" as const };

  const supabase = await createClient();
  const { data: slot, error: slotErr } = await supabase
    .from("event_contribution_slots")
    .select("id, event_id, team_id")
    .eq("id", slotId)
    .maybeSingle();
  if (slotErr || !slot) return { ok: false as const, error: "forbidden" as const };

  const { data: isParticipant } = await supabase.rpc("is_team_participant", { p_team_id: slot.team_id });
  if (!isParticipant) return { ok: false as const, error: "forbidden" as const };

  const { error } = await supabase.from("event_contribution_claims").insert({ slot_id: slotId });
  if (error) {
    if (error.code === "23505") return { ok: false as const, error: "taken" as const };
    return { ok: false as const, error: error.message };
  }

  const slug =
    teamSlug?.trim() ||
    (await headers()).get("x-sball-team-slug")?.trim() ||
    DEFAULT_TEAM_SLUG;
  revalidatePath(`/t/${slug}/schedule`);
  revalidatePath(`/t/${slug}/dashboard`);
  revalidateTag("events", "max");
  revalidateTag(`events-${slug}`, "max");
  return { ok: true as const };
}

export async function releaseContributionSlot(slotId: string, teamSlug?: string) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "sign_in" as const };

  const supabase = await createClient();
  const { error } = await supabase
    .from("event_contribution_claims")
    .delete()
    .eq("slot_id", slotId)
    .eq("claimed_by", user.id);
  if (error) return { ok: false as const, error: error.message };

  const slug =
    teamSlug?.trim() ||
    (await headers()).get("x-sball-team-slug")?.trim() ||
    DEFAULT_TEAM_SLUG;
  revalidatePath(`/t/${slug}/schedule`);
  revalidatePath(`/t/${slug}/dashboard`);
  revalidateTag("events", "max");
  revalidateTag(`events-${slug}`, "max");
  return { ok: true as const };
}
