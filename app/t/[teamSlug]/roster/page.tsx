import Link from "next/link";
import { getCachedRosterPlayers } from "@/lib/cached-public-data";
import { rosterJerseyPhotoUrl } from "@/lib/roster-photo-consent";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RosterBio } from "@/components/RosterBio";
import { getTeamBySlugPublic } from "@/lib/team-server";

export default async function RosterPage({ params }: { params: Promise<{ teamSlug: string }> }) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  const user = await getSessionUser();
  let useLive = false;
  let isTeamStaff = false;
  const supabase = user && team ? await createClient() : null;
  if (user && team && supabase) {
    const { data: isParticipant } = await supabase.rpc("is_team_participant", { p_team_id: team.id });
    useLive = !!isParticipant;
    if (useLive) {
      const { data: tm } = await supabase
        .from("team_members")
        .select("role")
        .eq("team_id", team.id)
        .eq("user_id", user.id)
        .maybeSingle();
      isTeamStaff = tm?.role === "staff" || tm?.role === "owner";
    }
  }
  const players =
    useLive && team && supabase
      ? (
          await supabase
            .from("players")
            .select(
              "id, first_name, last_name, jersey_number, bats, throws_hand, positions, bio, photo_path, roster_photo_consent, sort_order",
            )
            .eq("team_id", team.id)
            .order("sort_order", { ascending: true })
            .order("last_name", { ascending: true })
        ).data ?? []
      : await getCachedRosterPlayers(teamSlug);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Roster</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {(players ?? []).map((p) => {
          const img = rosterJerseyPhotoUrl(p.photo_path, p.roster_photo_consent, isTeamStaff);
          return (
            <li
              key={p.id}
              className="flex gap-4 rounded-xl surface-light border border-zinc-300 bg-white p-4 text-zinc-900 shadow-sm"
            >
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={img}
                  alt={`Photo of ${p.first_name} ${p.last_name}`}
                  className="h-24 w-24 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-lg bg-zinc-100 text-zinc-800">
                  —
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {p.first_name} {p.last_name}
                  {p.jersey_number ? <span className="text-zinc-700"> #{p.jersey_number}</span> : null}
                </p>
                <p className="text-sm text-zinc-800">
                  Bats: {p.bats} · Throws: {p.throws_hand}
                  {p.positions?.length ? ` · ${p.positions.join(", ")}` : ""}
                </p>
                {p.bio ? <RosterBio text={p.bio} /> : null}
                {user && (
                  <p className="mt-2">
                    <Link href={`/t/${teamSlug}/stats/player/${p.id}`} className="text-xs text-carolina hover:underline">
                      Hitting stats
                    </Link>
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {!players?.length && <p className="text-zinc-400">No players yet.</p>}
    </div>
  );
}
