"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { DEFAULT_TEAM_SLUG } from "@/lib/team-defaults";

const RSVP_STATUSES = new Set(["in", "out", "maybe"] as const);
type RsvpStatus = "in" | "out" | "maybe";

export async function saveEventRsvp(
  eventId: string,
  playerId: string,
  status: string,
  teamSlug?: string,
) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "sign_in" as const };
  if (!RSVP_STATUSES.has(status as RsvpStatus)) return { ok: false as const, error: "bad_status" as const };

  const supabase = await createClient();
  const { data: link } = await supabase
    .from("player_guardians")
    .select("id")
    .eq("player_id", playerId)
    .eq("user_id", user.id)
    .eq("status", "approved")
    .maybeSingle();
  if (!link) return { ok: false as const, error: "forbidden" as const };

  const { data: ev, error: evErr } = await supabase.from("events").select("team_id").eq("id", eventId).maybeSingle();
  if (evErr || !ev?.team_id) return { ok: false as const, error: "forbidden" as const };

  const { data: pl } = await supabase.from("players").select("team_id").eq("id", playerId).maybeSingle();
  if (!pl || pl.team_id !== ev.team_id) return { ok: false as const, error: "forbidden" as const };

  const { error } = await supabase.from("event_rsvps").upsert(
    {
      event_id: eventId,
      player_id: playerId,
      team_id: ev.team_id,
      status,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "event_id,player_id" },
  );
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
