import { createClient } from "@/lib/supabase/server";
import { updateTeamLogo, updateTeamName, updateYoutubeSettings } from "./actions";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; youtubeErr?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: ts } = await supabase.from("team_settings").select("*").limit(1).maybeSingle();
  const videoDefault = ts?.youtube_video_id
    ? `https://www.youtube.com/watch?v=${ts.youtube_video_id}`
    : "";
  const channelDefault = ts?.youtube_channel_id
    ? `https://www.youtube.com/channel/${ts.youtube_channel_id}`
    : "";

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">Team settings</h1>
      {sp.ok && <p className="text-sm text-emerald-700">Saved.</p>}
      {sp.youtubeErr === "video" && (
        <p className="text-sm text-red-600">Could not read that video link. Use a full YouTube URL or an 11-character video ID.</p>
      )}
      {sp.youtubeErr === "channel" && (
        <p className="text-sm text-red-600">
          Could not read that channel link. Paste your channel ID (starts with UC) or a URL like
          youtube.com/channel/UC…
        </p>
      )}
      <form action={updateTeamName} className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm">
        <div>
          <label className="text-sm font-medium">Team name</label>
          <input
            name="team_name"
            required
            defaultValue={ts?.team_name ?? ""}
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="btn-primary">
          Save name
        </button>
      </form>
      <form
        action={updateTeamLogo}
        className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
      >
        <div>
          <label className="text-sm font-medium">Team logo</label>
          <input name="logo" type="file" accept="image/*" className="mt-1 block w-full text-sm" />
        </div>
        <button type="submit" className="btn-primary">
          Upload logo
        </button>
      </form>
      <form action={updateYoutubeSettings} className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm">
        <h2 className="text-lg font-semibold">YouTube (Watch page)</h2>
        <p className="text-sm text-zinc-600">
          The public <strong>Watch</strong> page embeds your stream or videos. If both are set, the channel live player is
          used first (current live stream); otherwise the single video or live event ID is shown.
        </p>
        <div>
          <label className="text-sm font-medium" htmlFor="youtube_channel">
            Channel ID (optional, for “always live”)
          </label>
          <input
            id="youtube_channel"
            name="youtube_channel"
            defaultValue={channelDefault}
            placeholder="https://www.youtube.com/channel/UC…"
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="youtube_video">
            Video or live URL / ID (optional)
          </label>
          <input
            id="youtube_video"
            name="youtube_video"
            defaultValue={videoDefault}
            placeholder="https://www.youtube.com/watch?v=…"
            className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="btn-primary">
          Save YouTube
        </button>
      </form>
    </div>
  );
}
