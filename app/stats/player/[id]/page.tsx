import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { aggregatePlateAppearances, filterPasByGameMeta, type PaWithGameMeta } from "@/lib/stats";
import { plateRowsWithGameMeta } from "@/lib/stats/ingest";
import { StatsFilters } from "@/components/StatsFilters";
import { notFound } from "next/navigation";

export default async function PlayerStatsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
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

  const { id } = await params;
  const sp = await searchParams;
  const season = typeof sp.season === "string" ? sp.season : "";
  const from = typeof sp.from === "string" ? sp.from : "";
  const to = typeof sp.to === "string" ? sp.to : "";

  const supabase = await createClient();
  const { data: player } = await supabase
    .from("players")
    .select("id, first_name, last_name")
    .eq("id", id)
    .maybeSingle();
  if (!player) notFound();

  const { data: pas } = await supabase
    .from("plate_appearances")
    .select(
      `
    player_id,
    play_result,
    contact_quality,
    games ( game_date, season_label )
  `
    )
    .eq("player_id", id);

  const { data: gamesForSeasons } = await supabase.from("games").select("season_label");
  const seasons = [
    ...new Set(
      (gamesForSeasons ?? [])
        .map((g) => g.season_label)
        .filter((s): s is string => Boolean(s && String(s).trim()))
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
        <Link href="/stats" className="text-sm text-carolina hover:underline">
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
        action={`/stats/player/${id}`}
      />
      <div className="grid max-w-md gap-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-sm text-zinc-900 shadow-sm">
        <div className="flex justify-between">
          <span className="text-zinc-800">Plate appearances</span>
          <span className="font-medium">{s.pa}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-800">At-bats</span>
          <span className="font-medium">{s.ab}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-800">Hits</span>
          <span className="font-medium">{s.h}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-800">1B / 2B / 3B / HR</span>
          <span className="font-medium">
            {s.singles} / {s.doubles} / {s.triples} / {s.hr}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-800">AVG</span>
          <span className="font-medium">{s.ab ? s.ba.toFixed(3) : "—"}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-800">Hit % (tagged contact)</span>
          <span className="font-medium">
            {rows.some((r) => r.contact_quality)
              ? (s.hitPctAmongTaggedContact * 100).toFixed(0) + "%"
              : "—"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-800">Line drives (of tagged)</span>
          <span className="font-medium">
            {rows.some((r) => r.contact_quality)
              ? (s.lineDrivePctAmongTagged * 100).toFixed(0) + "%"
              : "—"}
          </span>
        </div>
      </div>
      <p className="max-w-xl text-xs text-zinc-400">
        Definitions match the team stats page: AB includes all logged result types; AVG is H/AB; hit % among PAs where
        contact type was recorded.
      </p>
    </div>
  );
}
