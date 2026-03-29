import { createClient } from "@/lib/supabase/server";
import { YouTubeEmbed } from "@/components/YouTubeEmbed";

export default async function WatchPage() {
  const supabase = await createClient();
  const { data: ts } = await supabase
    .from("team_settings")
    .select("youtube_video_id, youtube_channel_id")
    .limit(1)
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
