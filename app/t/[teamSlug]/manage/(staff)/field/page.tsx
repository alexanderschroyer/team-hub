import Link from "next/link";
import { notFound } from "next/navigation";
import { SoftballFieldRoster } from "@/components/manage/SoftballFieldRoster";
import { rosterJerseyPhotoUrl } from "@/lib/roster-photo-consent";
import { createClient } from "@/lib/supabase/server";
import type { RosterPlayerFieldInput } from "@/lib/softball-field-positions";
import { getTeamBySlugPublic } from "@/lib/team-server";

export default async function ManageFieldPage({ params }: { params: Promise<{ teamSlug: string }> }) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const tb = `/t/${teamSlug}`;
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("players")
    .select("id, first_name, last_name, jersey_number, positions, photo_path, roster_photo_consent")
    .eq("team_id", team.id)
    .eq("is_archived", false)
    .order("sort_order", { ascending: true })
    .order("last_name", { ascending: true });

  const players: RosterPlayerFieldInput[] = (rows ?? []).map((r) => ({
    id: r.id,
    first_name: r.first_name,
    last_name: r.last_name,
    jersey_number: r.jersey_number,
    positions: r.positions,
    photo_public_url: rosterJerseyPhotoUrl(r.photo_path, r.roster_photo_consent, true),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Field</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Roster positions on a defensive diagram. Edit players to change abbreviations.
          </p>
        </div>
        <Link href={`${tb}/roster`} className="btn-outline-on-dark text-sm">
          Public roster
        </Link>
      </div>

      {players.length === 0 ? (
        <p className="text-zinc-400">
          No active players.{" "}
          <Link href={`${tb}/manage/players/new`} className="text-carolina underline-offset-2 hover:underline">
            Add a player
          </Link>{" "}
          with positions like <span className="font-mono text-zinc-300">P, 1B, OF</span>.
        </p>
      ) : (
        <SoftballFieldRoster players={players} />
      )}
    </div>
  );
}
