"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaffForTeamSlug } from "@/lib/team-server";

function tb(teamSlug: string) {
  return `/t/${teamSlug}`;
}

export async function createGame(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const supabase = await createClient();
  const game_date = (formData.get("game_date") as string) || "";
  const opponent = (formData.get("opponent") as string)?.trim() || null;
  const season_label = (formData.get("season_label") as string)?.trim() || "";
  const rawEv = (formData.get("event_id") as string)?.trim();
  const event_id = rawEv ? rawEv : null;
  const rawHa = (formData.get("home_away") as string)?.trim();
  const home_away =
    rawHa === "home" || rawHa === "away" || rawHa === "neutral" ? rawHa : "neutral";

  let resolvedTeamId = team.id;
  if (event_id) {
    const { data: ev } = await supabase.from("events").select("team_id").eq("id", event_id).maybeSingle();
    if (!ev || (ev as { team_id: string }).team_id !== team.id) {
      throw new Error("Event does not belong to this team");
    }
    resolvedTeamId = (ev as { team_id: string }).team_id;
  }

  const { data, error } = await supabase
    .from("games")
    .insert({
      game_date,
      opponent,
      season_label,
      event_id: event_id || null,
      home_away,
      team_id: resolvedTeamId,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  const base = tb(teamSlug);
  revalidatePath(`${base}/manage/games`);
  revalidatePath(`${base}/manage`);
  revalidatePath(`${base}/dashboard`);
  revalidatePath(`${base}/manage/administration`);
  redirect(`${base}/manage/games/${data.id}`);
}

function parseOptionalInt(formData: FormData, key: string): number | null {
  const v = (formData.get(key) as string)?.trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export async function updateGameMeta(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const game_id = (formData.get("game_id") as string)?.trim();
  if (!game_id) throw new Error("Missing game");
  const supabase = await createClient();
  const rawHa = (formData.get("home_away") as string)?.trim();
  const home_away =
    rawHa === "home" || rawHa === "away" || rawHa === "neutral" ? rawHa : null;
  const our_score = parseOptionalInt(formData, "our_score");
  const their_score = parseOptionalInt(formData, "their_score");
  const { error } = await supabase
    .from("games")
    .update({ home_away, our_score, their_score })
    .eq("id", game_id)
    .eq("team_id", team.id);
  if (error) throw new Error(error.message);
  const base = tb(teamSlug);
  revalidatePath(`${base}/manage`);
  revalidatePath(`${base}/dashboard`);
  revalidatePath(`${base}/manage/administration`);
  revalidatePath(`${base}/manage/games`);
  revalidatePath(`${base}/manage/games/${game_id}`);
  redirect(`${base}/manage/games/${game_id}`);
}

export async function addPlateAppearance(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const supabase = await createClient();
  const game_id = formData.get("game_id") as string;
  const player_id = formData.get("player_id") as string;
  const play_result = formData.get("play_result") as string;
  const cq = (formData.get("contact_quality") as string)?.trim();
  const inning = formData.get("inning") ? Number(formData.get("inning")) : null;

  const { data: g } = await supabase.from("games").select("team_id").eq("id", game_id).maybeSingle();
  if (!g || (g as { team_id: string }).team_id !== team.id) throw new Error("Invalid game");

  const { data: last } = await supabase
    .from("plate_appearances")
    .select("sequence")
    .eq("game_id", game_id)
    .order("sequence", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sequence = (last?.sequence ?? 0) + 1;
  const { error } = await supabase.from("plate_appearances").insert({
    game_id,
    player_id,
    play_result,
    contact_quality: cq || null,
    inning,
    sequence,
  });
  if (error) throw new Error(error.message);
  const base = tb(teamSlug);
  revalidatePath(`${base}/manage/games/${game_id}`);
  revalidatePath(`${base}/stats`);
  redirect(`${base}/manage/games/${game_id}`);
}

export async function deletePlateAppearance(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const supabase = await createClient();
  const id = formData.get("pa_id") as string;
  const game_id = formData.get("game_id") as string;
  const { data: g } = await supabase.from("games").select("team_id").eq("id", game_id).maybeSingle();
  if (!g || (g as { team_id: string }).team_id !== team.id) throw new Error("Invalid game");
  await supabase.from("plate_appearances").delete().eq("id", id);
  const base = tb(teamSlug);
  revalidatePath(`${base}/manage/games/${game_id}`);
  revalidatePath(`${base}/stats`);
  redirect(`${base}/manage/games/${game_id}`);
}
