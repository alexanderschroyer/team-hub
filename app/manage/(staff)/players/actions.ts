"use server";

import { randomBytes } from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";

function parsePositions(raw: string) {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function createPlayer(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const supabase = await createClient();
  const invite_code = randomBytes(5).toString("hex").slice(0, 10);
  const { data: row, error } = await supabase
    .from("players")
    .insert({
      first_name: (formData.get("first_name") as string).trim(),
      last_name: (formData.get("last_name") as string).trim(),
      jersey_number: (formData.get("jersey_number") as string)?.trim() || null,
      bats: (formData.get("bats") as string) || "R",
      throws_hand: (formData.get("throws_hand") as string) || "R",
      positions: parsePositions((formData.get("positions") as string) || ""),
      bio: (formData.get("bio") as string) || "",
      sort_order: Number(formData.get("sort_order") || 0),
      invite_code,
    })
    .select("id")
    .single();
  if (error) {
    redirect(`/manage/players/new?err=${encodeURIComponent(error.message)}`);
  }
  if (!row) {
    redirect(`/manage/players/new?err=${encodeURIComponent("Could not create player")}`);
  }
  const file = formData.get("photo") as File | null;
  if (file && file.size > 0) {
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${row.id}.${ext}`;
    const buf = Buffer.from(await file.arrayBuffer());
    const { error: uerr } = await supabase.storage.from("player-photos").upload(path, buf, {
      upsert: true,
      contentType: file.type,
    });
    if (!uerr) await supabase.from("players").update({ photo_path: path }).eq("id", row.id);
  }
  revalidatePath("/roster");
  revalidatePath("/manage");
  revalidatePath("/manage/players");
  revalidateTag("players", "max");
  revalidateTag("roster", "max");
  redirect(`/manage/players?invite=${invite_code}`);
}

export async function updatePlayer(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const playerId = formData.get("player_id") as string;
  if (!playerId) throw new Error("Missing player");
  const supabase = await createClient();
  const { error } = await supabase
    .from("players")
    .update({
      first_name: (formData.get("first_name") as string).trim(),
      last_name: (formData.get("last_name") as string).trim(),
      jersey_number: (formData.get("jersey_number") as string)?.trim() || null,
      bats: (formData.get("bats") as string) || "R",
      throws_hand: (formData.get("throws_hand") as string) || "R",
      positions: parsePositions((formData.get("positions") as string) || ""),
      bio: (formData.get("bio") as string) || "",
      sort_order: Number(formData.get("sort_order") || 0),
      is_archived: formData.get("is_archived") === "on",
    })
    .eq("id", playerId);
  if (error) {
    redirect(`/manage/players/${playerId}?err=${encodeURIComponent(error.message)}`);
  }
  const file = formData.get("photo") as File | null;
  if (file && file.size > 0) {
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${playerId}.${ext}`;
    const buf = Buffer.from(await file.arrayBuffer());
    const { error: uerr } = await supabase.storage.from("player-photos").upload(path, buf, {
      upsert: true,
      contentType: file.type,
    });
    if (!uerr) await supabase.from("players").update({ photo_path: path }).eq("id", playerId);
  }
  revalidatePath("/roster");
  revalidatePath("/manage");
  revalidatePath("/manage/players");
  revalidatePath(`/manage/players/${playerId}`);
  revalidateTag("players", "max");
  revalidateTag("roster", "max");
  redirect("/manage/players");
}
