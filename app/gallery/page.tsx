import { createClient } from "@/lib/supabase/server";
import { getSessionUser, getProfile, isStaffRole } from "@/lib/auth";
import Link from "next/link";
import { GalleryUpload } from "@/components/GalleryUpload";
import { MediaCommentThread } from "@/components/MediaCommentThread";
import { TeamChat } from "@/components/TeamChat";
import { setGalleryModeration } from "./actions";
import type { TeamChatMessage } from "@/lib/chat-types";
import { galleryModerationLabel } from "@/lib/gallery-moderation-label";

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ media?: string }>;
}) {
  const { media: highlightMediaId } = await searchParams;
  const user = await getSessionUser();
  if (!user) {
    return (
      <p className="text-zinc-300">
        <Link href="/login" className="text-carolina underline">
          Log in
        </Link>{" "}
        to open Team hub.
      </p>
    );
  }

  const supabase = await createClient();
  const { data: isParticipant, error: rpcErr } = await supabase.rpc("is_team_participant");
  if (rpcErr || !isParticipant) {
    return (
      <div className="max-w-lg space-y-3 text-zinc-300">
        <h1 className="text-2xl font-bold text-zinc-100">Team hub</h1>
        <p>
          Only approved guardians and team staff can use Team hub. Request access with a player invite
          code from your coach on{" "}
          <Link href="/account" className="text-carolina underline">
            Account
          </Link>
          .
        </p>
      </div>
    );
  }

  const profile = await getProfile();
  const isStaff = isStaffRole(profile?.role);

  const { data: items } = await supabase
    .from("team_media")
    .select("id, storage_path, kind, caption, created_at, moderation_status")
    .order("created_at", { ascending: false });

  const urls: Record<string, string> = {};
  for (const it of items ?? []) {
    const { data, error } = await supabase.storage.from("team-gallery").createSignedUrl(it.storage_path, 3600);
    if (!error && data?.signedUrl) urls[it.id] = data.signedUrl;
  }

  const { data: chatRows } = await supabase
    .from("team_chat_messages")
    .select("id, created_at, author_id, author_display_name, body, team_media_id")
    .is("team_media_id", null)
    .order("created_at", { ascending: false })
    .limit(80);

  const generalChat = (chatRows ?? []) as TeamChatMessage[];
  const itemList = items ?? [];
  const galleryCount = itemList.length;

  return (
    <div className="space-y-8">
      <header className="border-b border-white/10 pb-8">
        <div className="flex flex-col gap-3">
          <span className="h-1 w-14 rounded-full bg-gradient-to-r from-carolina to-carolina-dark" aria-hidden />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Team hub</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
              Share photos and videos, chat with the team, and comment on shared posts.
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-10 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-6 lg:max-w-[calc(100%-20rem)]">
          <GalleryUpload />
          <section className="space-y-4" aria-labelledby="hub-shared-media-heading">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="hub-shared-media-heading" className="text-base font-semibold tracking-tight text-zinc-100">
                Shared media
              </h2>
              {galleryCount > 0 ? (
                <p className="text-xs tabular-nums text-zinc-500">
                  {galleryCount} {galleryCount === 1 ? "item" : "items"}
                </p>
              ) : null}
            </div>
            {galleryCount === 0 ? (
              <div
                className="surface-light rounded-2xl border border-zinc-200/90 bg-white px-6 py-14 text-center shadow-[0_12px_40px_-24px_rgba(10,22,40,0.35)] ring-1 ring-navy-900/8"
                role="status"
              >
                <p className="text-sm font-medium text-zinc-800">Nothing shared yet</p>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-zinc-600">
                  Upload a photo or video above. Everyone on the team will see it here.
                </p>
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
            {itemList.map((it) => {
              const src = urls[it.id];
              const expandComments = highlightMediaId === it.id;
              return (
                <figure
                  key={it.id}
                  className="overflow-hidden rounded-2xl surface-light border border-zinc-200/90 bg-white text-zinc-900 shadow-md ring-1 ring-black/[0.04] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  {src && it.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={src}
                      alt={it.caption?.trim() ? it.caption : "Team hub photo"}
                      className="h-56 w-full object-cover"
                    />
                  ) : src && it.kind === "video" ? (
                    <video src={src} controls className="h-56 w-full object-cover" />
                  ) : (
                    <div className="flex h-56 items-center justify-center text-zinc-800">No preview</div>
                  )}
                  <figcaption className="space-y-2 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-800">
                        {galleryModerationLabel(it.moderation_status, isStaff)}
                      </span>
                    </div>
                    {it.caption ? <p className="text-sm text-zinc-700">{it.caption}</p> : null}
                    <MediaCommentThread
                      mediaId={it.id}
                      currentUserId={user.id}
                      isStaff={isStaff}
                      defaultExpanded={expandComments}
                    />
                    {isStaff && (
                      <div className="flex flex-wrap gap-2 border-t border-zinc-100 pt-3">
                        <form action={setGalleryModeration}>
                          <input type="hidden" name="id" value={it.id} />
                          <input type="hidden" name="status" value="approved" />
                          <button type="submit" className="btn-sm-success">
                            Approve
                          </button>
                        </form>
                        <form action={setGalleryModeration}>
                          <input type="hidden" name="id" value={it.id} />
                          <input type="hidden" name="status" value="pending" />
                          <button type="submit" className="btn-sm-neutral">
                            Mark pending
                          </button>
                        </form>
                        <form action={setGalleryModeration}>
                          <input type="hidden" name="id" value={it.id} />
                          <input type="hidden" name="status" value="hidden" />
                          <button type="submit" className="btn-sm-danger">
                            Hide
                          </button>
                        </form>
                      </div>
                    )}
                  </figcaption>
                </figure>
              );
            })}
            </div>
          </section>
        </div>

        <aside className="w-full shrink-0 lg:w-80">
          <TeamChat initialMessages={generalChat} currentUserId={user.id} isStaff={isStaff} />
        </aside>
      </div>
    </div>
  );
}
