"use server";

import { randomBytes } from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { friendlyPlayerPhotoError, SHORT_STORAGE_RLS_SESSION_HINT } from "@/lib/player-photo-errors";
import { createServiceClient, serviceClientEnvIssue } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireStaffForTeamSlug } from "@/lib/team-server";

const DEFAULT_IMAGE_CONTENT_TYPE = "image/jpeg";

function extensionForPlayerPhoto(blob: Blob): string {
  if (blob instanceof File) {
    const ext = blob.name.split(".").pop();
    if (ext && /^[a-zA-Z0-9]+$/.test(ext)) return ext.toLowerCase();
  }
  const t = blob.type;
  if (t === "image/png") return "png";
  if (t === "image/webp") return "webp";
  if (t === "image/gif") return "gif";
  if (t === "image/jpeg" || t === "image/jpg") return "jpg";
  return "jpg";
}

function photoBlobFromForm(formData: FormData): Blob | null {
  const raw = formData.get("photo");
  if (raw == null || typeof raw === "string") return null;
  if (!(raw instanceof Blob) || raw.size <= 0) return null;
  return raw;
}

async function persistPlayerPhoto(
  supabase: SupabaseClient,
  teamId: string,
  playerId: string,
  blob: Blob,
): Promise<string | null> {
  const ext = extensionForPlayerPhoto(blob);
  const path = `${teamId}/${playerId}.${ext}`;
  const buf = Buffer.from(await blob.arrayBuffer());
  const contentType = blob.type?.trim() ? blob.type : DEFAULT_IMAGE_CONTENT_TYPE;
  const service = createServiceClient();
  const client = service ?? supabase;
  const usedServiceRole = service != null;
  if (process.env.NODE_ENV === "development" && !usedServiceRole) {
    const why = serviceClientEnvIssue();
    if (why) {
      console.warn(
        "[sball-site] Player photo upload uses the session Supabase client:",
        why,
        "Restart the dev server after changing .env.local.",
      );
    }
  }
  const { error: uerr } = await client.storage.from("player-photos").upload(path, buf, {
    upsert: true,
    contentType,
  });
  if (uerr) {
    const raw = (uerr.message ?? "").toLowerCase();
    if (!usedServiceRole && raw.includes("row-level security")) {
      const issue = serviceClientEnvIssue();
      return issue ? `${SHORT_STORAGE_RLS_SESSION_HINT} - ${issue}` : SHORT_STORAGE_RLS_SESSION_HINT;
    }
    return friendlyPlayerPhotoError("storage", uerr.message ?? "Upload failed", { usedServiceRole });
  }
  const { error: perr } = await client.from("players").update({ photo_path: path }).eq("id", playerId);
  if (perr) {
    return friendlyPlayerPhotoError("database", perr.message, { usedServiceRole });
  }
  return null;
}

function parsePositions(raw: string) {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function revalidateTeamPaths(teamSlug: string) {
  const tb = `/t/${teamSlug}`;
  revalidatePath(`${tb}/roster`);
  revalidatePath(`${tb}/manage`);
  revalidatePath(`${tb}/dashboard`);
  revalidatePath(`${tb}/manage/players`);
  revalidateTag("players", "max");
  revalidateTag("roster", "max");
}

export async function createPlayer(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const supabase = await createClient();
  const invite_code = randomBytes(5).toString("hex").slice(0, 10);
  const { data: row, error } = await supabase
    .from("players")
    .insert({
      team_id: team.id,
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
    redirect(`/t/${teamSlug}/manage/players/new?err=${encodeURIComponent(error.message)}`);
  }
  if (!row) {
    redirect(`/t/${teamSlug}/manage/players/new?err=${encodeURIComponent("Could not create player")}`);
  }
  const file = photoBlobFromForm(formData);
  if (file) {
    const photoErr = await persistPlayerPhoto(supabase, team.id, row.id, file);
    if (photoErr) {
      redirect(
        `/t/${teamSlug}/manage/players/${row.id}?err=${encodeURIComponent(`Photo not saved: ${photoErr}. Other details were saved; try uploading the photo again.`)}`,
      );
    }
  }
  revalidateTeamPaths(teamSlug);
  redirect(`/t/${teamSlug}/manage/players?invite=${invite_code}`);
}

export async function updatePlayer(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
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
    .eq("id", playerId)
    .eq("team_id", team.id);
  if (error) {
    redirect(`/t/${teamSlug}/manage/players/${playerId}?err=${encodeURIComponent(error.message)}`);
  }
  const file = photoBlobFromForm(formData);
  if (file) {
    const photoErr = await persistPlayerPhoto(supabase, team.id, playerId, file);
    if (photoErr) {
      redirect(`/t/${teamSlug}/manage/players/${playerId}?err=${encodeURIComponent(`Photo not saved: ${photoErr}`)}`);
    }
  }
  revalidateTeamPaths(teamSlug);
  revalidatePath(`/t/${teamSlug}/manage/players/${playerId}`);
  redirect(`/t/${teamSlug}/manage/players`);
}
