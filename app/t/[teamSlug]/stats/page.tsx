import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { getTeamBySlugPublic } from "@/lib/team-server";
import {
  aggregatePlateAppearances,
  filterPasByGameMeta,
  type PaRow,
  type PaWithGameMeta,
} from "@/lib/stats";
import { plateRowsWithGameMeta } from "@/lib/stats/ingest";
import { StatsFilters } from "@/components/StatsFilters";

export default async function StatsPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const tb = `/t/${teamSlug}`;
  const user = await getSessionUser();
  if (!user) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Team stats</h1>
        <p className="text-zinc-300">
          <Link href="/login" className="text-carolina underline">
            Log in
          </Link>{" "}
          to view hitting stats.
        </p>
      </div>
    );
  }

  const sp = await searchParams;
  const season = typeof sp.season === "string" ? sp.season : "";
  const from = typeof sp.from === "string" ? sp.from : "";
  const to = typeof sp.to === "string" ? sp.to : "";

  const supabase = await createClient();
  const { data: teamGames } = await supabase.from("games").select("id, season_label").eq("team_id", team.id);
  const gameIds = (teamGames ?? []).map((g) => (g as { id: string }).id);
  const [playersResult, pasResult, gamesForSeasonsResult] = await Promise.all([
    supabase.from("players").select("id, first_name, last_name").eq("team_id", team.id).eq("is_archived", false).order("last_name"),
    gameIds.length
      ? supabase.from("plate_appearances").select(`
    player_id,
    play_result,
    contact_quality,
    games ( game_date, season_label )
  `).in("game_id", gameIds)
      : Promise.resolve({ data: [] as never[] }),
    supabase.from("games").select("season_label").eq("team_id", team.id),
  ]);
  const { data: players } = playersResult;
  const { data: pas } = pasResult;
  const { data: gamesForSeasons } = gamesForSeasonsResult;
  const seasons = [
    ...new Set(
      (gamesForSeasons ?? [])
        .map((g) => g.season_label)
        .filter((s): s is string => Boolean(s && String(s).trim()))
    ),
  ].sort();

  const normalized = plateRowsWithGameMeta((pas ?? []) as Parameters<typeof plateRowsWithGameMeta>[0]);
  const byPlayerFull = new Map<string, PaWithGameMeta[]>();
  for (const { playerId, row } of normalized) {
    const list = byPlayerFull.get(playerId) ?? [];
    list.push(row);
    byPlayerFull.set(playerId, list);
  }

  const filterOpts = {
    season: season || undefined,
    from: from || undefined,
    to: to || undefined,
  };
  const allFiltered: PaRow[] = [];
  for (const pl of players ?? []) {
    const full = byPlayerFull.get(pl.id) ?? [];
    allFiltered.push(...filterPasByGameMeta(full, filterOpts));
  }
  const teamAgg = aggregatePlateAppearances(allFiltered);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Team stats</h1>
      <StatsFilters seasons={seasons} season={season} from={from} to={to} action={`${tb}/stats`} />
      <p className="max-w-2xl text-sm text-zinc-300">
        <strong>Hit</strong> means a single, double, triple, or home run. <strong>AB</strong> (at-bat) counts each logged
        plate appearance with a result that counts as an AB (all current result types). <strong>AVG</strong> (batting
        average) is hits ÷ AB. <strong>Hit % (tagged contact)</strong> is hits ÷ PAs where contact type was recorded —
        separate from AVG. Filters apply to games in range by season and/or game date.
      </p>
      <div className="overflow-x-auto rounded-xl surface-light border border-zinc-300 bg-white text-zinc-900 shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-300 bg-zinc-50 text-xs uppercase text-zinc-700">
            <tr>
              <th className="px-3 py-2">Player</th>
              <th className="px-3 py-2">PA</th>
              <th className="px-3 py-2">AB</th>
              <th className="px-3 py-2">H</th>
              <th className="px-3 py-2">1B</th>
              <th className="px-3 py-2">2B</th>
              <th className="px-3 py-2">3B</th>
              <th className="px-3 py-2">HR</th>
              <th className="px-3 py-2">AVG</th>
              <th className="px-3 py-2">Hit%*</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {(players ?? []).map((pl) => {
              const full = byPlayerFull.get(pl.id) ?? [];
              const rows = filterPasByGameMeta(full, filterOpts);
              const s = aggregatePlateAppearances(rows);
              const q = new URLSearchParams();
              if (season) q.set("season", season);
              if (from) q.set("from", from);
              if (to) q.set("to", to);
              const qs = q.toString();
              return (
                <tr key={pl.id} className="border-b border-zinc-100">
                  <td className="px-3 py-2 font-medium">
                    {pl.first_name} {pl.last_name}
                  </td>
                  <td className="px-3 py-2">{s.pa}</td>
                  <td className="px-3 py-2">{s.ab}</td>
                  <td className="px-3 py-2">{s.h}</td>
                  <td className="px-3 py-2">{s.singles}</td>
                  <td className="px-3 py-2">{s.doubles}</td>
                  <td className="px-3 py-2">{s.triples}</td>
                  <td className="px-3 py-2">{s.hr}</td>
                  <td className="px-3 py-2">{s.ab ? s.ba.toFixed(3) : "—"}</td>
                  <td className="px-3 py-2">
                    {rows.some((r) => r.contact_quality)
                      ? (s.hitPctAmongTaggedContact * 100).toFixed(0) + "%"
                      : "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      href={`${tb}/stats/player/${pl.id}${qs ? `?${qs}` : ""}`}
                      className="text-carolina hover:underline"
                    >
                      Detail
                    </Link>
                  </td>
                </tr>
              );
            })}
            <tr className="border-t-2 border-zinc-300 bg-zinc-50 font-semibold">
              <td className="px-3 py-2">Team total</td>
              <td className="px-3 py-2">{teamAgg.pa}</td>
              <td className="px-3 py-2">{teamAgg.ab}</td>
              <td className="px-3 py-2">{teamAgg.h}</td>
              <td className="px-3 py-2">{teamAgg.singles}</td>
              <td className="px-3 py-2">{teamAgg.doubles}</td>
              <td className="px-3 py-2">{teamAgg.triples}</td>
              <td className="px-3 py-2">{teamAgg.hr}</td>
              <td className="px-3 py-2">{teamAgg.ab ? teamAgg.ba.toFixed(3) : "—"}</td>
              <td className="px-3 py-2">
                {allFiltered.some((r) => r.contact_quality)
                  ? (teamAgg.hitPctAmongTaggedContact * 100).toFixed(0) + "%"
                  : "—"}
              </td>
              <td className="px-3 py-2" />
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-zinc-400">* Among PAs with contact type logged.</p>
    </div>
  );
}
