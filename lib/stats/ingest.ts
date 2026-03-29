import type { PaRow, PaWithGameMeta } from "./index";

type GameMeta = { game_date: string | null; season_label: string | null } | null;

/** Normalize Supabase nested `games` on plate_appearances rows. */
export function plateRowsWithGameMeta(
  rows: {
    player_id: string;
    play_result: string;
    contact_quality: string | null;
    games: GameMeta | GameMeta[] | null;
  }[]
): { playerId: string; row: PaWithGameMeta }[] {
  const out: { playerId: string; row: PaWithGameMeta }[] = [];
  for (const r of rows) {
    const raw = r.games;
    const g = Array.isArray(raw) ? raw[0] : raw;
    out.push({
      playerId: r.player_id,
      row: {
        play_result: r.play_result as PaRow["play_result"],
        contact_quality: r.contact_quality,
        game_date: g?.game_date ?? null,
        season_label: g?.season_label ?? null,
      },
    });
  }
  return out;
}
