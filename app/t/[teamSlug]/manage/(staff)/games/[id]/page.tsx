import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { addPlateAppearance, deletePlateAppearance, updateGameMeta } from "../actions";
import { getTeamBySlugPublic } from "@/lib/team-server";

function resultLabel(our: number | null, their: number | null): string | null {
  if (our == null || their == null) return null;
  if (our > their) return `W ${our}–${their}`;
  if (our < their) return `L ${our}–${their}`;
  return `T ${our}–${their}`;
}

const CONTACT = [
  { v: "", l: "— Contact —" },
  { v: "soft_grounder", l: "Soft grounder" },
  { v: "hard_grounder", l: "Hard grounder" },
  { v: "line_drive", l: "Line drive" },
  { v: "pop_up", l: "Pop up" },
  { v: "deep_shot", l: "Deep shot" },
  { v: "power_hit", l: "Power hit" },
];

const RESULTS = [
  { v: "single", l: "Single" },
  { v: "double", l: "Double" },
  { v: "triple", l: "Triple" },
  { v: "home_run", l: "Home run" },
  { v: "out_at_first", l: "Out at 1st" },
  { v: "out_at_second", l: "Out at 2nd" },
  { v: "out_at_third", l: "Out at 3rd" },
  { v: "out_at_home", l: "Out at home" },
  { v: "caught_out", l: "Caught out" },
  { v: "thrown_out_first", l: "Thrown out at 1st" },
  { v: "thrown_out_second", l: "Thrown out at 2nd" },
  { v: "thrown_out_third", l: "Thrown out at 3rd" },
  { v: "thrown_out_home", l: "Thrown out at home" },
];

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ teamSlug: string; id: string }>;
}) {
  const { teamSlug, id } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const supabase = await createClient();
  const { data: game } = await supabase.from("games").select("*").eq("id", id).eq("team_id", team.id).single();
  if (!game) notFound();
  const { data: players } = await supabase
    .from("players")
    .select("id, first_name, last_name")
    .eq("team_id", team.id)
    .eq("is_archived", false)
    .order("last_name");
  const { data: pas } = await supabase
    .from("plate_appearances")
    .select("id, sequence, inning, contact_quality, play_result, players(first_name, last_name)")
    .eq("game_id", id)
    .order("sequence", { ascending: true });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">
        Game {game.game_date}
        {game.opponent ? ` vs ${game.opponent}` : ""}
      </h1>
      <form
        action={updateGameMeta.bind(null, teamSlug)}
        className="max-w-xl space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
      >
        <input type="hidden" name="game_id" value={id} />
        <h2 className="text-sm font-semibold text-zinc-800">Game details</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label className="text-sm font-medium">Venue</label>
            <select
              name="home_away"
              defaultValue={(game.home_away as string | null) ?? ""}
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
            >
              <option value="">— Unset —</option>
              <option value="home">Home</option>
              <option value="away">Away</option>
              <option value="neutral">Neutral</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Our score</label>
            <input
              name="our_score"
              type="number"
              min={0}
              defaultValue={game.our_score ?? ""}
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Their score</label>
            <input
              name="their_score"
              type="number"
              min={0}
              defaultValue={game.their_score ?? ""}
              className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        {resultLabel(game.our_score, game.their_score) ? (
          <p className="text-sm font-medium text-zinc-800">
            Result:{" "}
            <span className="text-carolina-dark">{resultLabel(game.our_score, game.their_score)}</span>
          </p>
        ) : (
          <p className="text-xs text-zinc-600">Enter both scores to record a final.</p>
        )}
        <button type="submit" className="btn-primary">
          Save game details
        </button>
      </form>
      <form
        action={addPlateAppearance.bind(null, teamSlug)}
        className="max-w-xl space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
      >
        <input type="hidden" name="game_id" value={id} />
        <div>
          <label className="text-sm font-medium">Player</label>
          <select name="player_id" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            {(players ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.first_name} {p.last_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Contact</label>
          <select name="contact_quality" className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            {CONTACT.map((c) => (
              <option key={c.v || "x"} value={c.v}>
                {c.l}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Result</label>
          <select name="play_result" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm">
            {RESULTS.map((c) => (
              <option key={c.v} value={c.v}>
                {c.l}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Inning (optional)</label>
          <input name="inning" type="number" min={1} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="btn-primary">
          Add batting result
        </button>
      </form>
      <div className="overflow-x-auto rounded-xl surface-light border border-zinc-300 bg-white text-zinc-900 shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-300 bg-zinc-50 text-xs uppercase text-zinc-700">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Player</th>
              <th className="px-3 py-2">Contact</th>
              <th className="px-3 py-2">Result</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {(pas ?? []).map((r) => {
              const raw = r.players as unknown;
              const pl = (Array.isArray(raw) ? raw[0] : raw) as
                | { first_name: string; last_name: string }
                | null
                | undefined;
              return (
                <tr key={r.id} className="border-b border-zinc-100">
                  <td className="px-3 py-2">{r.sequence}</td>
                  <td className="px-3 py-2">
                    {pl?.first_name} {pl?.last_name}
                  </td>
                  <td className="px-3 py-2">{r.contact_quality ?? "—"}</td>
                  <td className="px-3 py-2">{r.play_result}</td>
                  <td className="px-3 py-2">
                    <form action={deletePlateAppearance.bind(null, teamSlug)}>
                      <input type="hidden" name="pa_id" value={r.id} />
                      <input type="hidden" name="game_id" value={id} />
                      <button type="submit" className="btn-sm-danger">
                        Remove
                      </button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
