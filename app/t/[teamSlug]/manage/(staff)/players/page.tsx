import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ManagePlayerListRow } from "@/components/manage/ManagePlayerListRow";
import { getTeamBySlugPublic } from "@/lib/team-server";

export default async function ManagePlayersPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamSlug: string }>;
  searchParams: Promise<{ invite?: string }>;
}) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const tb = `/t/${teamSlug}`;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: players } = await supabase
    .from("players")
    .select("id, first_name, last_name, jersey_number, invite_code, is_archived, photo_path")
    .eq("team_id", team.id)
    .order("sort_order")
    .order("last_name");

  return (
    <div className="space-y-4">
      {sp.invite && (
        <p className="rounded-lg border border-carolina/30 bg-carolina/15 px-4 py-2 text-sm text-carolina">
          New invite code for parents: <span className="font-mono font-semibold">{sp.invite}</span>
        </p>
      )}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Players</h1>
        <Link href={`${tb}/manage/players/new`} className="btn-primary btn-on-dark">
          Add player
        </Link>
      </div>
      {(players ?? []).length === 0 ? (
        <div
          className="rounded-xl border border-zinc-200 bg-zinc-50/90 px-6 py-14 text-center text-zinc-800 shadow-sm"
          role="status"
        >
          <p className="font-medium">No players yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-600">
            Add roster members to generate invite codes for parents.
          </p>
          <Link href={`${tb}/manage/players/new`} className="btn-primary mt-6 inline-flex">
            Add your first player
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-300 rounded-xl surface-light border border-zinc-300 bg-white text-zinc-900 shadow-sm">
          {(players ?? []).map((p) => (
            <ManagePlayerListRow
              key={p.id}
              teamBasePath={tb}
              teamSlug={teamSlug}
              id={p.id}
              firstName={p.first_name}
              lastName={p.last_name}
              jerseyNumber={p.jersey_number}
              inviteCode={p.invite_code}
              isArchived={p.is_archived}
              photoPath={p.photo_path}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
