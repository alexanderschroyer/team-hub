"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaffForTeamSlug } from "@/lib/team-server";
import { parseYoutubeChannelId, parseYoutubeVideoId } from "@/lib/youtube-ids";

function revalidateTeam(teamSlug: string) {
  const tb = `/t/${teamSlug}`;
  revalidatePath("/");
  revalidatePath(tb);
  revalidatePath(`${tb}/manage`);
  revalidatePath(`${tb}/dashboard`);
  revalidatePath(`${tb}/manage/administration`);
  revalidatePath(`${tb}/manage/settings`);
  revalidateTag("team-settings", "max");
}

export async function updateTeamName(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const team_name = (formData.get("team_name") as string).trim();
  const supabase = await createClient();
  const { data: ts } = await supabase.from("team_settings").select("id").eq("team_id", team.id).maybeSingle();
  if (ts?.id) {
    await supabase.from("team_settings").update({ team_name }).eq("id", ts.id);
  }
  revalidateTeam(teamSlug);
  redirect(`/t/${teamSlug}/manage/settings?ok=1`);
}

export async function updateTeamLogo(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const supabase = await createClient();
  const raw = formData.get("logo");
  if (raw == null || typeof raw === "string" || !(raw instanceof Blob) || raw.size <= 0) {
    redirect(`/t/${teamSlug}/manage/settings`);
  }
  const ext =
    raw instanceof File && raw.name.includes(".")
      ? (raw.name.split(".").pop() || "png").replace(/[^a-zA-Z0-9]/g, "") || "png"
      : "png";
  const path = `${team.id}/logo-${Date.now()}.${ext}`;
  const buf = Buffer.from(await raw.arrayBuffer());
  const contentType = raw.type?.trim() ? raw.type : "image/png";
  const { error: uerr } = await supabase.storage.from("team-assets").upload(path, buf, {
    upsert: true,
    contentType,
  });
  if (uerr) throw new Error(uerr.message);
  const { data: ts } = await supabase.from("team_settings").select("id").eq("team_id", team.id).maybeSingle();
  if (ts?.id) await supabase.from("team_settings").update({ logo_path: path }).eq("id", ts.id);
  revalidateTeam(teamSlug);
  redirect(`/t/${teamSlug}/manage/settings?ok=1`);
}

export async function updateYoutubeSettings(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const videoRaw = String(formData.get("youtube_video") ?? "");
  const channelRaw = String(formData.get("youtube_channel") ?? "");
  const videoId = videoRaw.trim() ? parseYoutubeVideoId(videoRaw) : null;
  const channelId = channelRaw.trim() ? parseYoutubeChannelId(channelRaw) : null;

  if (videoRaw.trim() && !videoId) redirect(`/t/${teamSlug}/manage/settings?youtubeErr=video`);
  if (channelRaw.trim() && !channelId) redirect(`/t/${teamSlug}/manage/settings?youtubeErr=channel`);

  const supabase = await createClient();
  const { data: ts } = await supabase.from("team_settings").select("id").eq("team_id", team.id).maybeSingle();
  if (ts?.id) {
    await supabase
      .from("team_settings")
      .update({ youtube_video_id: videoId, youtube_channel_id: channelId })
      .eq("id", ts.id);
  }
  revalidatePath(`/t/${teamSlug}/watch`);
  revalidateTeam(teamSlug);
  redirect(`/t/${teamSlug}/manage/settings?ok=1`);
}

function safeDocFilename(name: string): string {
  const base = name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120);
  return base || "document";
}

export async function uploadTeamDocument(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const title = (formData.get("doc_title") as string)?.trim();
  const staffOnly = formData.get("doc_staff_only") === "on";
  const raw = formData.get("doc_file");
  if (!title) redirect(`/t/${teamSlug}/manage/settings?docErr=title`);
  if (raw == null || typeof raw === "string" || !(raw instanceof Blob) || raw.size <= 0) {
    redirect(`/t/${teamSlug}/manage/settings?docErr=file`);
  }

  const supabase = await createClient();
  const fileId = crypto.randomUUID();
  const fname = raw instanceof File ? safeDocFilename(raw.name) : "upload";
  const storagePath = `${team.id}/${fileId}/${fname}`;
  const buf = Buffer.from(await raw.arrayBuffer());
  const contentType = raw.type?.trim() ? raw.type : "application/octet-stream";
  const { error: uerr } = await supabase.storage.from("team-documents").upload(storagePath, buf, {
    upsert: false,
    contentType,
  });
  if (uerr) redirect(`/t/${teamSlug}/manage/settings?docErr=${encodeURIComponent(uerr.message)}`);

  const { error: ierr } = await supabase.from("team_documents").insert({
    team_id: team.id,
    title,
    storage_path: storagePath,
    staff_only: staffOnly,
    sort_order: 0,
  });
  if (ierr) {
    await supabase.storage.from("team-documents").remove([storagePath]);
    redirect(`/t/${teamSlug}/manage/settings?docErr=${encodeURIComponent(ierr.message)}`);
  }

  revalidatePath("/account");
  revalidateTeam(teamSlug);
  redirect(`/t/${teamSlug}/manage/settings?docOk=1`);
}

export async function deleteTeamDocument(teamSlug: string, formData: FormData) {
  const { team } = await requireStaffForTeamSlug(teamSlug);
  const id = (formData.get("document_id") as string)?.trim();
  if (!id) redirect(`/t/${teamSlug}/manage/settings?docErr=missing`);
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("team_documents")
    .select("storage_path")
    .eq("id", id)
    .eq("team_id", team.id)
    .maybeSingle();
  if (!row?.storage_path) redirect(`/t/${teamSlug}/manage/settings?docErr=missing`);
  await supabase.storage.from("team-documents").remove([row.storage_path]);
  await supabase.from("team_documents").delete().eq("id", id).eq("team_id", team.id);
  revalidatePath("/account");
  revalidateTeam(teamSlug);
  redirect(`/t/${teamSlug}/manage/settings?docOk=1`);
}
