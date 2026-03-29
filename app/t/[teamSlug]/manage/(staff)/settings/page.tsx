import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ManageTeamLogoForm } from "@/components/manage/ManageTeamLogoForm";
import { getTeamBySlugPublic } from "@/lib/team-server";
import { deleteTeamDocument, updateTeamName, updateYoutubeSettings, uploadTeamDocument } from "./actions";

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamSlug: string }>;
  searchParams: Promise<{ ok?: string; youtubeErr?: string; docOk?: string; docErr?: string }>;
}) {
  const { teamSlug } = await params;
  const sp = await searchParams;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();

  const supabase = await createClient();
  const { data: ts } = await supabase.from("team_settings").select("*").eq("team_id", team.id).maybeSingle();
  const { data: teamDocs } = await supabase
    .from("team_documents")
    .select("id, title, staff_only, created_at")
    .eq("team_id", team.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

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
      {sp.docOk && <p className="text-sm text-emerald-700">Document updated.</p>}
      {sp.docErr === "title" && <p className="text-sm text-red-600">Enter a document title.</p>}
      {sp.docErr === "file" && <p className="text-sm text-red-600">Choose a file to upload.</p>}
      {sp.docErr && sp.docErr !== "title" && sp.docErr !== "file" && sp.docErr !== "missing" && (
        <p className="text-sm text-red-600">{decodeURIComponent(sp.docErr)}</p>
      )}
      <form
        action={updateTeamName.bind(null, teamSlug)}
        className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
      >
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
      <ManageTeamLogoForm teamSlug={teamSlug} />
      <form
        action={updateYoutubeSettings.bind(null, teamSlug)}
        className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
      >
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

      <div className="space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm">
        <h2 className="text-lg font-semibold">Team documents</h2>
        <p className="text-sm text-zinc-600">
          Upload PDFs or files for families. “Staff only” hides the file from guardians (coaches still see it in this list
          for management).
        </p>
        <form action={uploadTeamDocument.bind(null, teamSlug)} className="space-y-3 border-b border-zinc-200 pb-4">
          <div>
            <label className="text-sm font-medium">Title</label>
            <input name="doc_title" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium">File</label>
            <input name="doc_file" type="file" required className="mt-1 block w-full text-sm" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="doc_staff_only" />
            Staff only
          </label>
          <button type="submit" className="btn-primary">
            Upload
          </button>
        </form>
        <ul className="space-y-2">
          {(teamDocs ?? []).map((d) => (
            <li
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm"
            >
              <span>
                {d.title}
                {d.staff_only ? (
                  <span className="ml-2 text-xs font-medium text-zinc-500">(staff only)</span>
                ) : null}
              </span>
              <form action={deleteTeamDocument.bind(null, teamSlug)}>
                <input type="hidden" name="document_id" value={d.id} />
                <button type="submit" className="text-xs text-red-700 underline">
                  Delete
                </button>
              </form>
            </li>
          ))}
        </ul>
        {(teamDocs ?? []).length === 0 ? <p className="text-sm text-zinc-500">No documents yet.</p> : null}
      </div>
    </div>
  );
}
