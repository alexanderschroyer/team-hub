import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { InviteCodeField } from "@/components/InviteCodeField";

export default async function ManagePlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: players } = await supabase
    .from("players")
    .select("id, first_name, last_name, jersey_number, invite_code, is_archived")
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
        <Link href="/manage/players/new" className="btn-primary btn-on-dark">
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
          <Link href="/manage/players/new" className="btn-primary mt-6 inline-flex">
            Add your first player
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-300 rounded-xl surface-light border border-zinc-300 bg-white text-zinc-900 shadow-sm">
          {(players ?? []).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <Link href={`/manage/players/${p.id}`} className="font-medium hover:underline">
                  {p.first_name} {p.last_name}
                </Link>
                {p.jersey_number ? <span className="text-zinc-700"> #{p.jersey_number}</span> : null}
                {p.is_archived ? <span className="ml-2 text-xs text-carolina-dark">archived</span> : null}
              </div>
              <div className="flex flex-col items-end gap-0.5 text-right">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Invite code</span>
                <InviteCodeField code={p.invite_code} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
