import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { aggregatePlateAppearances, filterPasByGameMeta, type PaWithGameMeta } from "@/lib/stats";
import { plateRowsWithGameMeta } from "@/lib/stats/ingest";
import { StatsFilters } from "@/components/StatsFilters";
import { getTeamBySlugPublic } from "@/lib/team-server";

export default async function PlayerStatsPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamSlug: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { teamSlug, id } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const tb = `/t/${teamSlug}`;

  const user = await getSessionUser();
  if (!user) {
    return (
      <p>
        <Link href="/login" className="text-carolina underline">
          Log in
        </Link>{" "}
        to view stats.
      </p>
    );
  }

  const sp = await searchParams;
  const season = typeof sp.season === "string" ? sp.season : "";
  const from = typeof sp.from === "string" ? sp.from : "";
  const to = typeof sp.to === "string" ? sp.to : "";

  const supabase = await createClient();
  const { data: player } = await supabase
    .from("players")
    .select("id, first_name, last_name, team_id")
    .eq("id", id)
    .maybeSingle();
  if (!player || (player as { team_id: string }).team_id !== team.id) notFound();

  const { data: teamGames } = await supabase.from("games").select("id, season_label").eq("team_id", team.id);
  const gameIds = (teamGames ?? []).map((g) => (g as { id: string }).id);

  const { data: pas } =
    gameIds.length === 0
      ? { data: [] as never[] }
      : await supabase
          .from("plate_appearances")
          .select(
            `
    player_id,
    play_result,
    contact_quality,
    games ( game_date, season_label )
  `,
          )
          .eq("player_id", id)
          .in("game_id", gameIds);

  const seasons = [
    ...new Set(
      (teamGames ?? [])
        .map((g) => (g as { season_label: string }).season_label)
        .filter((s): s is string => Boolean(s && String(s).trim())),
    ),
  ].sort();

  const normalized = plateRowsWithGameMeta((pas ?? []) as Parameters<typeof plateRowsWithGameMeta>[0]);
  const full: PaWithGameMeta[] = normalized.map((n) => n.row);
  const rows = filterPasByGameMeta(full, {
    season: season || undefined,
    from: from || undefined,
    to: to || undefined,
  });
  const s = aggregatePlateAppearances(rows);

  return (
    <div className="space-y-6">
      <p>
        <Link href={`${tb}/stats`} className="text-sm text-carolina hover:underline">
          ← Team stats
        </Link>
      </p>
      <h1 className="text-2xl font-bold">
        {player.first_name} {player.last_name}
      </h1>
      <StatsFilters
        seasons={seasons}
        season={season}
        from={from}
        to={to}
        action={`${tb}/stats/player/${id}`}
      />
      <div className="grid max-w-md gap-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-sm text-zinc-900 shadow-sm">
        <div className="flex justify-between">
          <span className="text-zinc-600">PA</span>
          <span className="font-medium">{s.pa}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-600">AB</span>
          <span className="font-medium">{s.ab}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-600">H</span>
          <span className="font-medium">{s.h}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-600">1B</span>
          <span className="font-medium">{s.singles}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-600">2B</span>
          <span className="font-medium">{s.doubles}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-600">3B</span>
          <span className="font-medium">{s.triples}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-600">HR</span>
          <span className="font-medium">{s.hr}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-600">AVG</span>
          <span className="font-medium">{s.ab ? s.ba.toFixed(3) : "—"}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-600">Hit % (tagged contact)</span>
          <span className="font-medium">
            {rows.some((r) => r.contact_quality)
              ? `${(s.hitPctAmongTaggedContact * 100).toFixed(0)}%`
              : "—"}
          </span>
        </div>
      </div>
      <p className="text-xs text-zinc-400">Among PAs with contact type logged for hit percentage.</p>
    </div>
  );
}
