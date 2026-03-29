"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { parseYoutubeChannelId, parseYoutubeVideoId } from "@/lib/youtube-ids";

export async function updateTeamName(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const team_name = (formData.get("team_name") as string).trim();
  const supabase = await createClient();
  const { data: ts } = await supabase.from("team_settings").select("id").limit(1).maybeSingle();
  if (ts?.id) {
    await supabase.from("team_settings").update({ team_name }).eq("id", ts.id);
  }
  revalidatePath("/");
  revalidatePath("/manage");
  revalidatePath("/manage/administration");
  revalidatePath("/manage/settings");
  revalidateTag("team-settings", "max");
  redirect("/manage/settings?ok=1");
}

export async function updateTeamLogo(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const supabase = await createClient();
  const file = formData.get("logo") as File | null;
  if (!file || file.size === 0) redirect("/manage/settings");
  const path = `logo-${Date.now()}.${file.name.split(".").pop() || "png"}`;
  const buf = Buffer.from(await file.arrayBuffer());
  const { error: uerr } = await supabase.storage.from("team-assets").upload(path, buf, {
    upsert: true,
    contentType: file.type,
  });
  if (uerr) throw new Error(uerr.message);
  const { data: ts } = await supabase.from("team_settings").select("id").limit(1).maybeSingle();
  if (ts?.id) await supabase.from("team_settings").update({ logo_path: path }).eq("id", ts.id);
  revalidatePath("/");
  revalidatePath("/manage/settings");
  revalidateTag("team-settings", "max");
  redirect("/manage/settings?ok=1");
}

export async function updateYoutubeSettings(formData: FormData) {
  const staff = await requireStaff();
  if (!staff) redirect("/login");
  const videoRaw = String(formData.get("youtube_video") ?? "");
  const channelRaw = String(formData.get("youtube_channel") ?? "");
  const videoId = videoRaw.trim() ? parseYoutubeVideoId(videoRaw) : null;
  const channelId = channelRaw.trim() ? parseYoutubeChannelId(channelRaw) : null;

  if (videoRaw.trim() && !videoId) redirect("/manage/settings?youtubeErr=video");
  if (channelRaw.trim() && !channelId) redirect("/manage/settings?youtubeErr=channel");

  const supabase = await createClient();
  const { data: ts } = await supabase.from("team_settings").select("id").limit(1).maybeSingle();
  if (ts?.id) {
    await supabase
      .from("team_settings")
      .update({ youtube_video_id: videoId, youtube_channel_id: channelId })
      .eq("id", ts.id);
  }
  revalidatePath("/");
  revalidatePath("/watch");
  revalidatePath("/manage/settings");
  revalidateTag("team-settings", "max");
  redirect("/manage/settings?ok=1");
}
