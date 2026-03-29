import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createGame } from "./actions";
import { getTeamBySlugPublic } from "@/lib/team-server";

function venueLabel(homeAway: string | null): string | null {
  if (homeAway === "home") return "Home";
  if (homeAway === "away") return "Away";
  if (homeAway === "neutral") return "Neutral";
  return null;
}

function resultSnippet(our: number | null, their: number | null): string | null {
  if (our == null || their == null) return null;
  if (our > their) return `W ${our}–${their}`;
  if (our < their) return `L ${our}–${their}`;
  return `T ${our}–${their}`;
}

export default async function ManageGamesPage({ params }: { params: Promise<{ teamSlug: string }> }) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const supabase = await createClient();
  const { data: games } = await supabase
    .from("games")
    .select("id, game_date, opponent, season_label, home_away, our_score, their_score")
    .eq("team_id", team.id)
    .order("game_date", { ascending: false });
  const { data: events } = await supabase
    .from("events")
    .select("id, title, start_at")
    .eq("team_id", team.id)
    .eq("type", "game")
    .order("start_at", { ascending: true });
  const tb = `/t/${teamSlug}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Games</h1>
        <p className="mt-1 text-sm text-zinc-400">Log results per player for team stats.</p>
      </div>
      <form
        action={createGame.bind(null, teamSlug)}
        className="max-w-lg space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
      >
        <div>
          <label className="text-sm font-medium">Game date</label>
          <input name="game_date" type="date" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Opponent</label>
          <input name="opponent" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Season label</label>
          <input name="season_label" placeholder="2026 Spring" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium">Venue</label>
          <select name="home_away" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            <option value="neutral">Neutral</option>
            <option value="home">Home</option>
            <option value="away">Away</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Link calendar event (optional)</label>
          <select name="event_id" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            <option value="">— None —</option>
            {(events ?? []).map((e) => (
              <option key={e.id} value={e.id}>
                {e.title} ({new Date(e.start_at).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn-primary">
          Create game
        </button>
      </form>
      <ul className="divide-y divide-zinc-300 rounded-xl surface-light border border-zinc-300 bg-white text-zinc-900 shadow-sm">
        {(games ?? []).map((g) => {
          const venue = venueLabel(g.home_away);
          const snippet = resultSnippet(g.our_score, g.their_score);
          return (
            <li key={g.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3">
              <Link href={`${tb}/manage/games/${g.id}`} className="font-medium hover:underline">
                {g.game_date}
                {g.opponent ? ` vs ${g.opponent}` : ""}
              </Link>
              {venue ? (
                <span className="rounded-md bg-zinc-200 px-1.5 py-0.5 text-xs font-medium text-zinc-800">
                  {venue === "Home" ? "vs" : venue === "Away" ? "@" : "Neutral"}
                </span>
              ) : null}
              {snippet ? (
                <span className="rounded-md bg-carolina/15 px-1.5 py-0.5 text-xs font-semibold text-zinc-800">
                  {snippet}
                </span>
              ) : null}
              {g.season_label ? <span className="text-xs text-zinc-700">{g.season_label}</span> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
