import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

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
      <ul className="divide-y divide-zinc-300 rounded-xl surface-light border border-zinc-300 bg-white text-zinc-900 shadow-sm">
        {(players ?? []).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <Link href={`/manage/players/${p.id}`} className="font-medium hover:underline">
                {p.first_name} {p.last_name}
              </Link>
              {p.jersey_number ? <span className="text-zinc-700"> #{p.jersey_number}</span> : null}
              {p.is_archived ? <span className="ml-2 text-xs text-carolina-dark">archived</span> : null}
            </div>
            <span className="font-mono text-xs text-zinc-700">Invite: {p.invite_code ?? "—"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
