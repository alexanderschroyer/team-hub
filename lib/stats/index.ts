export type PlayResult =
  | "single"
  | "double"
  | "triple"
  | "home_run"
  | "out_at_first"
  | "out_at_second"
  | "out_at_third"
  | "out_at_home"
  | "caught_out"
  | "thrown_out_first"
  | "thrown_out_second"
  | "thrown_out_third"
  | "thrown_out_home";

const HITS: PlayResult[] = ["single", "double", "triple", "home_run"];

export function isHit(r: PlayResult) {
  return HITS.includes(r);
}

/** All current `play_result` values count as an official AB; extend when walks/HBP/sacs exist. */
export function countsAsAtBat(_playResult: PlayResult): boolean {
  void _playResult;
  return true;
}

export function hitBucket(r: PlayResult): "1b" | "2b" | "3b" | "hr" | null {
  if (r === "single") return "1b";
  if (r === "double") return "2b";
  if (r === "triple") return "3b";
  if (r === "home_run") return "hr";
  return null;
}

export type PaRow = { play_result: PlayResult; contact_quality: string | null };

export type PaWithGameMeta = PaRow & {
  game_date: string | null;
  season_label: string | null;
};

export function aggregatePlateAppearances(rows: PaRow[]) {
  let ab = 0;
  let h = 0;
  let b1 = 0,
    b2 = 0,
    b3 = 0,
    hr = 0;
  const tagged = rows.filter((r) => r.contact_quality);
  let lineDrives = 0;
  for (const row of rows) {
    if (row.contact_quality === "line_drive") lineDrives += 1;
    if (!countsAsAtBat(row.play_result)) continue;
    ab += 1;
    if (isHit(row.play_result)) {
      h += 1;
      const b = hitBucket(row.play_result);
      if (b === "1b") b1 += 1;
      else if (b === "2b") b2 += 1;
      else if (b === "3b") b3 += 1;
      else if (b === "hr") hr += 1;
    }
  }
  const ba = ab > 0 ? h / ab : 0;
  const hitsTagged = tagged.filter((r) => isHit(r.play_result)).length;
  const hitPctAmongTaggedContact = tagged.length > 0 ? hitsTagged / tagged.length : 0;
  return {
    pa: rows.length,
    ab,
    h,
    singles: b1,
    doubles: b2,
    triples: b3,
    hr,
    ba,
    hitPctAmongTaggedContact,
    lineDrivePctAmongTagged: tagged.length > 0 ? lineDrives / tagged.length : 0,
  };
}

/** Filter plate appearances by linked game metadata (season label and optional date range, ISO date strings YYYY-MM-DD). */
export function filterPasByGameMeta(
  rows: PaWithGameMeta[],
  opts: { season?: string; from?: string; to?: string }
): PaRow[] {
  return rows
    .filter((r) => {
      if (opts.season && (r.season_label ?? "") !== opts.season) return false;
      const gd = r.game_date;
      if (opts.from && gd && gd < opts.from) return false;
      if (opts.to && gd && gd > opts.to) return false;
      return true;
    })
    .map(({ play_result, contact_quality }) => ({ play_result, contact_quality }));
}
