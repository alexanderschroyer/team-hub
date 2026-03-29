export type GameForRecord = {
  home_away: string | null;
  our_score: number | null;
  their_score: number | null;
};

export type RecordSplit = { w: number; l: number; t: number };

export type ComputedRecord = {
  overall: RecordSplit;
  home: RecordSplit;
  away: RecordSplit;
  neutral: RecordSplit;
  /** Completed games (both scores) with no home/away label */
  unlabeledVenueCompletedCount: number;
};

function emptySplit(): RecordSplit {
  return { w: 0, l: 0, t: 0 };
}

function outcome(our: number, their: number): "w" | "l" | "t" {
  if (our > their) return "w";
  if (our < their) return "l";
  return "t";
}

function bump(split: RecordSplit, o: "w" | "l" | "t") {
  if (o === "w") split.w += 1;
  else if (o === "l") split.l += 1;
  else split.t += 1;
}

export function computeRecord(games: GameForRecord[]): ComputedRecord {
  const overall = emptySplit();
  const home = emptySplit();
  const away = emptySplit();
  const neutral = emptySplit();
  let unlabeledVenueCompletedCount = 0;

  for (const g of games) {
    const ours = g.our_score;
    const theirs = g.their_score;
    if (ours == null || theirs == null) continue;

    const o = outcome(ours, theirs);
    bump(overall, o);

    const ha = g.home_away;
    if (ha === "home") bump(home, o);
    else if (ha === "away") bump(away, o);
    else if (ha === "neutral") bump(neutral, o);
    else unlabeledVenueCompletedCount += 1;
  }

  return { overall, home, away, neutral, unlabeledVenueCompletedCount };
}

export function winPct(split: RecordSplit): number | null {
  const n = split.w + split.l + split.t;
  if (n === 0) return null;
  return split.w / n;
}

/** Games needing attention: partial scores, or final without venue label */
export function countGamesNeedingAttention(games: GameForRecord[]): number {
  let n = 0;
  for (const g of games) {
    const hasOur = g.our_score != null;
    const hasTheir = g.their_score != null;
    if (hasOur !== hasTheir) {
      n += 1;
      continue;
    }
    if (hasOur && hasTheir && !g.home_away) n += 1;
  }
  return n;
}

export function formatSplit(split: RecordSplit): string {
  const parts: string[] = [];
  if (split.w) parts.push(`${split.w}W`);
  if (split.l) parts.push(`${split.l}L`);
  if (split.t) parts.push(`${split.t}T`);
  return parts.length ? parts.join(" · ") : "—";
}
