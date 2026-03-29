/** Defensive positions on a standard infield/outfield diagram (view from above, home at bottom). */

export type FieldSlotId = "P" | "C" | "1B" | "2B" | "3B" | "SS" | "LF" | "CF" | "RF";

/** Normalized 0–100 coords; y increases downward (home plate low). */
export const SLOT_COORDINATES: Record<FieldSlotId, { cx: number; cy: number }> = {
  P: { cx: 50, cy: 58 },
  C: { cx: 50, cy: 78 },
  "1B": { cx: 76, cy: 64 },
  "2B": { cx: 50, cy: 36 },
  "3B": { cx: 24, cy: 64 },
  SS: { cx: 36, cy: 48 },
  LF: { cx: 14, cy: 22 },
  CF: { cx: 50, cy: 10 },
  RF: { cx: 86, cy: 22 },
};

const ALL_SLOTS: FieldSlotId[] = ["P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"];

/** Map common spellings / abbreviations to slot ids (single token, already uppercased-ish). */
function aliasToSlots(key: string): FieldSlotId[] | null {
  const k = key.replace(/\./g, "").replace(/\s+/g, " ").trim();
  if (!k) return null;

  const direct: Record<string, FieldSlotId> = {
    P: "P",
    PITCHER: "P",
    C: "C",
    CATCHER: "C",
    "1B": "1B",
    "1ST": "1B",
    FIRST: "1B",
    "2B": "2B",
    "2ND": "2B",
    SECOND: "2B",
    "3B": "3B",
    "3RD": "3B",
    THIRD: "3B",
    SS: "SS",
    SHORT: "SS",
    SHORTSTOP: "SS",
    LF: "LF",
    LEFT: "LF",
    LEFTFIELD: "LF",
    "LEFT FIELD": "LF",
    CF: "CF",
    CENTER: "CF",
    CENTRE: "CF",
    CENTERFIELD: "CF",
    CENTREFIELD: "CF",
    "CENTER FIELD": "CF",
    "CENTRE FIELD": "CF",
    RF: "RF",
    RIGHT: "RF",
    RIGHTFIELD: "RF",
    "RIGHT FIELD": "RF",
  };

  if (k === "OF" || k === "OUTFIELD" || k === "OUTFIELDER" || k === "OUTFIELDERS") {
    return ["LF", "CF", "RF"];
  }

  const single = direct[k];
  if (single) return [single];

  return null;
}

export function normalizePositionToken(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\./g, "")
    .toUpperCase();
}

/** Returns slot ids for one roster token; empty array if unknown. */
export function positionTokenToSlotIds(token: string): FieldSlotId[] {
  const n = normalizePositionToken(token);
  if (!n) return [];
  const mapped = aliasToSlots(n);
  return mapped ?? [];
}

export type RosterPlayerFieldInput = {
  id: string;
  first_name: string;
  last_name: string;
  jersey_number: string | null;
  positions: string[] | null;
  /** Resolved public storage URL for field thumbnails; null if no photo. */
  photo_public_url: string | null;
};

export type SlotPlacement = {
  playerId: string;
  firstName: string;
  lastName: string;
  jerseyNumber: string | null;
  positionsDisplay: string;
  photoPublicUrl: string | null;
};

export type UnplacedRow = {
  playerId: string;
  displayName: string;
  jerseyNumber: string | null;
  tokens: string[];
};

function emptyBySlot(): Record<FieldSlotId, SlotPlacement[]> {
  return ALL_SLOTS.reduce(
    (acc, id) => {
      acc[id] = [];
      return acc;
    },
    {} as Record<FieldSlotId, SlotPlacement[]>,
  );
}

/**
 * Maps each player's position strings to field slots. All recognized tokens create markers;
 * unrecognized tokens are listed per player in `unplacedByPlayer`.
 */
export function computeFieldPlacements(players: RosterPlayerFieldInput[]): {
  bySlot: Record<FieldSlotId, SlotPlacement[]>;
  unplacedByPlayer: UnplacedRow[];
} {
  const bySlot = emptyBySlot();
  const unplacedByPlayer: UnplacedRow[] = [];

  for (const p of players) {
    const rawList = p.positions?.filter((s) => s && String(s).trim()) ?? [];
    const unmapped: string[] = [];
    const slotsForPlayer = new Set<FieldSlotId>();
    const positionsDisplay = rawList.length ? rawList.join(", ") : "";

    for (const raw of rawList) {
      const slots = positionTokenToSlotIds(raw);
      if (slots.length === 0) {
        const trimmed = raw.trim();
        if (trimmed) unmapped.push(trimmed);
        continue;
      }
      for (const s of slots) slotsForPlayer.add(s);
    }

    const placement: SlotPlacement = {
      playerId: p.id,
      firstName: p.first_name,
      lastName: p.last_name,
      jerseyNumber: p.jersey_number,
      positionsDisplay,
      photoPublicUrl: p.photo_public_url,
    };

    for (const s of slotsForPlayer) {
      bySlot[s].push(placement);
    }

    if (unmapped.length) {
      unplacedByPlayer.push({
        playerId: p.id,
        displayName: `${p.first_name} ${p.last_name}`.trim(),
        jerseyNumber: p.jersey_number,
        tokens: unmapped,
      });
    }
  }

  return { bySlot, unplacedByPlayer };
}
