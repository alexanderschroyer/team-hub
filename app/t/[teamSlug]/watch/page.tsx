import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { YouTubeEmbed } from "@/components/YouTubeEmbed";
import { getTeamBySlugPublic } from "@/lib/team-server";

export default async function WatchPage({ params }: { params: Promise<{ teamSlug: string }> }) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const supabase = await createClient();
  const { data: ts } = await supabase
    .from("team_settings")
    .select("youtube_video_id, youtube_channel_id")
    .eq("team_id", team.id)
    .maybeSingle();

  const channelId = ts?.youtube_channel_id?.trim() || null;
  const videoId = ts?.youtube_video_id?.trim() || null;
  const hasEmbed = !!(channelId || videoId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Watch</h1>
        <p className="mt-2 max-w-2xl text-zinc-300">
          Live streams and replays from our YouTube channel play here when staff have configured a stream or video in
          team settings.
        </p>
      </div>
      {hasEmbed ? (
        <YouTubeEmbed channelId={channelId} videoId={videoId} title="Team YouTube" />
      ) : (
        <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-zinc-400">
          No stream or video is configured yet. Check back later, or ask a team staff member to add a YouTube link in
          Manage → Settings.
        </p>
      )}
    </div>
  );
}
