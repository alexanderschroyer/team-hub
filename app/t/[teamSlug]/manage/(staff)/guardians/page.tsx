import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setGuardianStatus } from "./actions";
import { getTeamBySlugPublic } from "@/lib/team-server";

function statusLabel(status: string): string {
  if (status === "pending") return "Pending approval";
  if (status === "approved") return "Approved";
  return status;
}

export default async function GuardiansPage({ params }: { params: Promise<{ teamSlug: string }> }) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const supabase = await createClient();
  const { data: teamPlayers } = await supabase.from("players").select("id").eq("team_id", team.id);
  const playerIds = (teamPlayers ?? []).map((p) => (p as { id: string }).id);
  const { data: rows } =
    playerIds.length === 0
      ? { data: [] as never[] }
      : await supabase
          .from("player_guardians")
          .select("id, status, user_id, players(first_name, last_name)")
          .in("player_id", playerIds)
          .order("created_at", { ascending: false });

  const userIds = [...new Set((rows ?? []).map((r) => r.user_id))];
  const nameByUserId = new Map<string, string | null>();
  if (userIds.length) {
    const { data: profs } = await supabase.from("profiles").select("id, display_name").in("id", userIds);
    for (const p of profs ?? []) nameByUserId.set(p.id, p.display_name);
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Guardian requests</h1>
      <ul className="divide-y divide-zinc-300 rounded-xl surface-light border border-zinc-300 bg-white text-zinc-900 shadow-sm">
        {(rows ?? []).map((r) => {
          const raw = r.players as unknown;
          const pl = (Array.isArray(raw) ? raw[0] : raw) as
            | { first_name: string; last_name: string }
            | null
            | undefined;
          const guardianLabel = nameByUserId.get(r.user_id)?.trim() || "Guardian";
          return (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">
                  {pl?.first_name} {pl?.last_name}
                </p>
                <p className="text-xs text-zinc-700">
                  {guardianLabel} · {statusLabel(r.status)}
                </p>
              </div>
              <div className="flex gap-2">
                {r.status === "pending" && (
                  <form action={setGuardianStatus.bind(null, teamSlug)}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="approved" />
                    <button type="submit" className="btn-sm-emerald-solid">
                      Approve
                    </button>
                  </form>
                )}
                {r.status === "approved" && (
                  <form action={setGuardianStatus.bind(null, teamSlug)}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="pending" />
                    <button type="submit" className="btn-sm-neutral">
                      Revoke
                    </button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {!rows?.length && <p className="text-zinc-400">No guardian links yet.</p>}
    </div>
  );
}
