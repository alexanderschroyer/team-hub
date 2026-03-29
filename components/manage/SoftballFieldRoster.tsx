import Link from "next/link";
import {
  computeFieldPlacements,
  SLOT_COORDINATES,
  type FieldSlotId,
  type RosterPlayerFieldInput,
  type SlotPlacement,
} from "@/lib/softball-field-positions";

const SLOT_ORDER: FieldSlotId[] = ["P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"];
const MARKER_R = 3.2;

function markerNudge(index: number, total: number): { dx: number; dy: number } {
  if (total <= 1) return { dx: 0, dy: 0 };
  const r = 4.2;
  const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
  return { dx: Math.cos(angle) * r, dy: Math.sin(angle) * r };
}

function shortLabel(first: string, last: string, jersey: string | null): string {
  if (jersey) return `#${jersey}`;
  const a = first?.trim()?.[0] ?? "";
  const b = last?.trim()?.[0] ?? "";
  return `${a}${b}`.toUpperCase() || "?";
}

function markerTip(pl: SlotPlacement): string {
  return `${pl.firstName} ${pl.lastName}${pl.jerseyNumber ? ` #${pl.jerseyNumber}` : ""} — ${pl.positionsDisplay || "positions"}`;
}

export function SoftballFieldRoster({ players }: { players: RosterPlayerFieldInput[] }) {
  const { bySlot, unplacedByPlayer } = computeFieldPlacements(players);

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-400">
        Positions come from each player&apos;s roster entry. Every recognized abbreviation is shown;{" "}
        <span className="text-zinc-300">OF</span> places the player at left, center, and right outfield.
      </p>

      <div className="overflow-hidden rounded-xl border border-zinc-600/40 bg-navy-900/50 p-4 ring-1 ring-white/5">
        <svg
          viewBox="0 0 100 100"
          className="mx-auto h-auto w-full max-w-lg text-zinc-100"
          role="img"
          aria-label="Softball field diagram with players by defensive position"
        >
          <title>Softball field</title>
          <defs>
            <linearGradient id="fieldGrass" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1a3d2e" />
              <stop offset="100%" stopColor="#0f2a1f" />
            </linearGradient>
            <linearGradient id="infieldDirt" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#a89872" />
              <stop offset="100%" stopColor="#8b7a58" />
            </linearGradient>
            <clipPath id="fieldPlayerPhotoClip">
              <circle cx="0" cy="0" r={MARKER_R} />
            </clipPath>
          </defs>

          <rect width="100" height="100" fill="url(#fieldGrass)" rx="1" />

          <path
            d="M 6 30 Q 50 2 94 30 L 94 98 L 6 98 Z"
            fill="#142218"
            opacity="0.45"
          />

          <path
            d="M 50 88 L 76 64 L 50 36 L 24 64 Z"
            fill="url(#infieldDirt)"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="0.2"
          />

          <path d="M 50 88 L 76 64" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.35" />
          <path d="M 50 88 L 24 64" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.35" />
          <path d="M 24 64 L 50 36 L 76 64" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.22" />

          <path
            d="M 10 28 Q 50 6 90 28"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="0.25"
          />

          <path
            d="M 47 88 L 50 92 L 53 88 Z"
            fill="rgba(255,255,255,0.85)"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="0.08"
          />

          {SLOT_ORDER.map((slotId) => {
            const { cx, cy } = SLOT_COORDINATES[slotId];
            const list = bySlot[slotId];
            return (
              <g key={slotId}>
                <text
                  x={cx}
                  y={cy - 9}
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.55)"
                  className="font-semibold uppercase tracking-wide"
                  style={{ fontSize: "2.5px" }}
                >
                  {slotId}
                </text>
                {list.map((pl, idx) => {
                  const { dx, dy } = markerNudge(idx, list.length);
                  const x = cx + dx;
                  const y = cy + dy;
                  const label = shortLabel(pl.firstName, pl.lastName, pl.jerseyNumber);
                  const tip = markerTip(pl);
                  const photoUrl = pl.photoPublicUrl;
                  return (
                    <a
                      key={`${pl.playerId}-${idx}`}
                      href={`/manage/players/${pl.playerId}`}
                      className="cursor-pointer outline-none focus-visible:ring-0"
                    >
                      <g transform={`translate(${x}, ${y})`} className="transition-opacity hover:opacity-90">
                        <title>{tip}</title>
                        {photoUrl ? (
                          <>
                            <g clipPath="url(#fieldPlayerPhotoClip)">
                              <image
                                href={photoUrl}
                                x={-MARKER_R}
                                y={-MARKER_R}
                                width={MARKER_R * 2}
                                height={MARKER_R * 2}
                                preserveAspectRatio="xMidYMid slice"
                              />
                            </g>
                            <circle
                              r={MARKER_R}
                              fill="none"
                              stroke="var(--carolina, #4b9cd3)"
                              strokeWidth="0.35"
                            />
                          </>
                        ) : (
                          <>
                            <circle
                              r={MARKER_R}
                              fill="#0a1628"
                              stroke="var(--carolina, #4b9cd3)"
                              strokeWidth="0.35"
                            />
                            <text
                              y="1.1"
                              textAnchor="middle"
                              fill="#f4f4f5"
                              className="font-bold"
                              style={{ fontSize: "2.2px" }}
                            >
                              {label}
                            </text>
                          </>
                        )}
                      </g>
                    </a>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {unplacedByPlayer.length > 0 ? (
        <div className="rounded-xl border border-amber-600/30 bg-amber-950/20 p-4 ring-1 ring-amber-500/10">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-200/90">Not on diagram</h2>
          <p className="mt-1 text-sm text-zinc-400">
            These position labels are not mapped to a spot yet (abbreviations like P, 1B, LF, OF work best).
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {unplacedByPlayer.map((row) => (
              <li key={row.playerId} className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-zinc-200">
                <Link
                  href={`/manage/players/${row.playerId}`}
                  className="font-medium text-carolina underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carolina focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950"
                >
                  {row.displayName}
                  {row.jerseyNumber ? ` #${row.jerseyNumber}` : ""}
                </Link>
                <span className="text-zinc-500">—</span>
                <span className="text-zinc-400">{row.tokens.join(", ")}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
