"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";

export async function createGame(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const supabase = await createClient();
  const game_date = (formData.get("game_date") as string) || "";
  const opponent = (formData.get("opponent") as string)?.trim() || null;
  const season_label = (formData.get("season_label") as string)?.trim() || "";
  const rawEv = (formData.get("event_id") as string)?.trim();
  const event_id = rawEv ? rawEv : null;
  const rawHa = (formData.get("home_away") as string)?.trim();
  const home_away =
    rawHa === "home" || rawHa === "away" || rawHa === "neutral" ? rawHa : "neutral";
  const { data, error } = await supabase
    .from("games")
    .insert({
      game_date,
      opponent,
      season_label,
      event_id: event_id || null,
      home_away,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/manage/games");
  revalidatePath("/manage");
  revalidatePath("/manage/administration");
  redirect(`/manage/games/${data.id}`);
}

function parseOptionalInt(formData: FormData, key: string): number | null {
  const v = (formData.get(key) as string)?.trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export async function updateGameMeta(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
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
    .eq("id", game_id);
  if (error) throw new Error(error.message);
  revalidatePath("/manage");
  revalidatePath("/manage/administration");
  revalidatePath("/manage/games");
  revalidatePath(`/manage/games/${game_id}`);
  redirect(`/manage/games/${game_id}`);
}

export async function addPlateAppearance(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const supabase = await createClient();
  const game_id = formData.get("game_id") as string;
  const player_id = formData.get("player_id") as string;
  const play_result = formData.get("play_result") as string;
  const cq = (formData.get("contact_quality") as string)?.trim();
  const inning = formData.get("inning") ? Number(formData.get("inning")) : null;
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
  revalidatePath(`/manage/games/${game_id}`);
  revalidatePath("/stats");
  redirect(`/manage/games/${game_id}`);
}

export async function deletePlateAppearance(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const supabase = await createClient();
  const id = formData.get("pa_id") as string;
  const game_id = formData.get("game_id") as string;
  await supabase.from("plate_appearances").delete().eq("id", id);
  revalidatePath(`/manage/games/${game_id}`);
  revalidatePath("/stats");
  redirect(`/manage/games/${game_id}`);
}
