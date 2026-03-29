import Link from "next/link";
import type { ReactNode } from "react";
import type { ComputedRecord } from "@/lib/manage-game-record";
import type { ContributionsBundle } from "@/lib/event-contributions-data";
import { formatSplit, winPct } from "@/lib/manage-game-record";
import { formatEventRange } from "@/lib/format-event-range";
import { ScheduleEventContributions } from "@/components/ScheduleEventContributions";
import {
  IconBoltGrid,
  IconCalendar,
  IconCalendarEmpty,
  IconChart,
  IconImage,
  IconPulse,
  IconRecord,
  IconScoreboardEmpty,
  IconUsers,
} from "@/components/manage/ManageDashboardIcons";

type UpcomingEvent = {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  location: string;
  type: string;
  notes: string | null;
  arrival_offset_minutes: number | null;
  what_to_bring: string | null;
};

const NOTE_PREVIEW_MAX = 120;

function shortNotePreview(notes: string | null | undefined): string | null {
  const t = notes?.trim();
  if (!t) return null;
  return t.length <= NOTE_PREVIEW_MAX ? t : `${t.slice(0, NOTE_PREVIEW_MAX - 1)}…`;
}

function pctLabel(p: number | null): string {
  if (p == null) return "—";
  return `${Math.round(p * 1000) / 10}%`;
}

const manageCard =
  "rounded-xl border border-zinc-600/25 bg-gradient-to-br from-navy-800/35 to-navy-950/50 p-5 shadow-[0_20px_50px_-28px_rgba(0,0,0,0.55)] ring-1 ring-white/5 backdrop-blur-sm";

const manageHero =
  "relative overflow-hidden rounded-xl border border-carolina/35 bg-gradient-to-br from-navy-900 via-navy-900 to-navy-800 p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)] ring-1 ring-white/10";

const sectionIconBadge =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-carolina/10 text-carolina ring-1 ring-carolina/15";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carolina focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950";

const actionTile = `group flex w-full min-h-0 flex-col items-center gap-1.5 self-start rounded-xl border border-zinc-600/30 bg-navy-900/30 px-3 py-3 text-center text-sm font-medium text-zinc-200 ring-1 ring-white/5 transition-[color,background-color,border-color,transform] duration-150 hover:border-carolina/40 hover:bg-navy-800/50 hover:text-carolina active:scale-[0.98] ${focusRing}`;

const actionIconWrap = "flex size-8 shrink-0 items-center justify-center text-zinc-400 group-hover:text-carolina";

function ActionTileIcon({ children }: { children: ReactNode }) {
  return <span className={actionIconWrap}>{children}</span>;
}

function SectionHeader({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={sectionIconBadge} aria-hidden>
        {icon}
      </span>
      <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">{children}</h2>
    </div>
  );
}

function StatTile({
  title,
  split,
  sub,
}: {
  title: string;
  split: string;
  sub: string;
}) {
  return (
    <div className={`${manageCard} flex min-h-[7.5rem] flex-col`}>
      <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">{title}</h3>
      <p className="mt-3 text-2xl font-semibold tabular-nums text-zinc-100">{split}</p>
      <p className="mt-auto pt-2 text-xs text-zinc-500">{sub}</p>
    </div>
  );
}

export function ManageDashboard({
  teamBasePath,
  teamSlug,
  teamName,
  isStaff,
  record,
  upcomingEvents,
  rosterCount,
  contributionsBundle,
  currentUserId,
  teamParticipant,
}: {
  teamBasePath: string;
  teamSlug: string;
  teamName: string;
  isStaff: boolean;
  record: ComputedRecord;
  upcomingEvents: UpcomingEvent[];
  rosterCount: number;
  contributionsBundle: ContributionsBundle;
  currentUserId: string;
  teamParticipant: boolean;
}) {
  const tb = teamBasePath;
  const { overall, home, away, neutral } = record;
  const played = overall.w + overall.l + overall.t;
  const neutralPlayed = neutral.w + neutral.l + neutral.t;
  const homePlayed = home.w + home.l + home.t;
  const awayPlayed = away.w + away.l + away.t;

  return (
    <div className="space-y-8">
      <div className={manageHero}>
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-carolina/15 blur-2xl" />
        <p className="text-xs font-medium uppercase tracking-wider text-carolina">Dashboard</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-50">{teamName}</h1>
        <p className="mt-2 max-w-xl text-sm text-zinc-400">
          {isStaff
            ? "Team snapshot: record, upcoming events, and roster. Use Administration for editing players, games, events, and settings."
            : "Your team at a glance: record, what’s next on the calendar, and roster size. Open the schedule, stats, or team hub anytime."}
        </p>
      </div>

      <div className="space-y-4">
        <div className={manageCard}>
          <SectionHeader icon={<IconRecord className="h-4 w-4" />}>Record</SectionHeader>
          {played === 0 ? (
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
              <div className="flex shrink-0 justify-center text-zinc-500 sm:justify-start">
                <IconScoreboardEmpty className="h-12 w-12 text-carolina/50" />
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                <p className="text-sm leading-relaxed text-zinc-300">
                  {isStaff
                    ? "No completed games yet. Add scores on finished games to see your record and splits."
                    : "No completed games yet. Follow the schedule and stats as the season gets underway."}
                </p>
                <div className="flex flex-wrap gap-2">
                  {isStaff ? (
                    <Link href={`${tb}/manage/games`} className={`btn-primary btn-on-dark ${focusRing}`}>
                      Go to games
                    </Link>
                  ) : null}
                  <Link href={`${tb}/schedule`} className={`${isStaff ? "btn-outline-dark" : "btn-primary btn-on-dark"} ${focusRing}`}>
                    Schedule
                  </Link>
                  <Link href={`${tb}/stats`} className={`btn-outline-dark ${focusRing}`}>
                    Stats
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              <p className="mt-4 text-4xl font-bold tabular-nums text-carolina sm:text-5xl">
                {overall.w}–{overall.l}
                {overall.t > 0 ? `–${overall.t}` : ""}
              </p>
              <p className="mt-2 text-sm text-zinc-400">
                Win {pctLabel(winPct(overall))} · {played} game{played === 1 ? "" : "s"}
              </p>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatTile
            title="Home"
            split={formatSplit(home)}
            sub={homePlayed === 0 ? "No labeled home games" : pctLabel(winPct(home))}
          />
          <StatTile
            title="Away"
            split={formatSplit(away)}
            sub={awayPlayed === 0 ? "No labeled away games" : pctLabel(winPct(away))}
          />
        </div>

        {neutralPlayed > 0 ? (
          <div className={manageCard}>
            <SectionHeader icon={<IconRecord className="h-4 w-4" />}>Neutral</SectionHeader>
            <p className="mt-4 text-2xl font-semibold tabular-nums text-zinc-100">{formatSplit(neutral)}</p>
            <p className="mt-1 text-xs text-zinc-500">{pctLabel(winPct(neutral))}</p>
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={manageCard}>
          <SectionHeader icon={<IconCalendar className="h-4 w-4" />}>Next up</SectionHeader>
          {upcomingEvents.length === 0 ? (
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
              <div className="flex shrink-0 justify-center text-zinc-500 sm:justify-start">
                <IconCalendarEmpty className="h-12 w-12 text-carolina/50" />
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                <p className="text-sm text-zinc-300">
                  {isStaff
                    ? "Nothing on the calendar yet. Add practices, games, or team events."
                    : "Nothing upcoming yet. Check the full schedule for practices and games."}
                </p>
                <div className="flex flex-wrap gap-2">
                  {isStaff ? (
                    <Link href={`${tb}/manage/events/new`} className={`btn-primary btn-on-dark ${focusRing}`}>
                      New event
                    </Link>
                  ) : null}
                  <Link href={`${tb}/schedule`} className={`${isStaff ? "btn-outline-dark" : "btn-primary btn-on-dark"} ${focusRing}`}>
                    Schedule
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {upcomingEvents.map((ev) => {
                const when = formatEventRange(ev.start_at, ev.end_at);
                const loc = ev.location.trim();
                const mapHref =
                  loc.length > 0
                    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc)}`
                    : "";
                const notePreview = shortNotePreview(ev.notes);
                return (
                  <li key={ev.id} className="border-b border-zinc-700/40 pb-3 last:border-0 last:pb-0">
                    {isStaff ? (
                      <Link
                        href={`${tb}/manage/events/${ev.id}`}
                        className={`font-medium text-zinc-100 hover:text-carolina hover:underline ${focusRing} rounded-sm`}
                      >
                        {ev.title}
                      </Link>
                    ) : (
                      <span className="font-medium text-zinc-100">{ev.title}</span>
                    )}
                    <p className="text-xs text-zinc-500">{when}</p>
                    {loc ? (
                      <p className="text-xs text-zinc-400">
                        <a
                          href={mapHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`text-carolina underline-offset-2 hover:underline ${focusRing} rounded-sm`}
                        >
                          {loc}
                        </a>
                      </p>
                    ) : null}
                    {ev.arrival_offset_minutes != null && ev.arrival_offset_minutes > 0 ? (
                      <p className="text-xs text-zinc-400">Arrive ~{ev.arrival_offset_minutes} min early</p>
                    ) : null}
                    {ev.what_to_bring?.trim() ? (
                      <p className="text-xs text-zinc-300">Bring: {ev.what_to_bring.trim()}</p>
                    ) : null}
                    {notePreview ? (
                      <p className="line-clamp-2 text-xs text-zinc-500">{notePreview}</p>
                    ) : null}
                    <p className="text-xs capitalize text-zinc-600">{ev.type}</p>
                    {teamParticipant ? (
                      <ScheduleEventContributions
                        teamSlug={teamSlug}
                        slots={(contributionsBundle.slotsByEventId[ev.id] ?? []).map((s) => ({
                          id: s.id,
                          label: s.label,
                        }))}
                        claimBySlotId={contributionsBundle.claimDisplayBySlotId}
                        currentUserId={currentUserId}
                        canInteract={teamParticipant}
                        variant="dashboard"
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          {upcomingEvents.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {isStaff ? (
                <Link href={`${tb}/manage/events/new`} className={`btn-primary btn-on-dark ${focusRing}`}>
                  New event
                </Link>
              ) : null}
              <Link href={`${tb}/schedule`} className={`${isStaff ? "btn-outline-dark" : "btn-primary btn-on-dark"} ${focusRing}`}>
                Full schedule
              </Link>
            </div>
          ) : null}
        </div>

        <div className={manageCard}>
          <SectionHeader icon={<IconPulse className="h-4 w-4" />}>Team pulse</SectionHeader>
          <div className="mt-4 rounded-lg bg-navy-950/40 p-3 ring-1 ring-white/5">
            <dl className="space-y-0 text-sm">
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-zinc-400">Active players</dt>
                <dd className="text-xl font-semibold tabular-nums text-carolina">{rosterCount}</dd>
              </div>
            </dl>
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            <Link href={`${tb}/roster`} className={`text-carolina underline-offset-2 hover:underline ${focusRing} rounded-sm`}>
              View roster
            </Link>
            {isStaff ? (
              <>
                {" · "}
                <Link
                  href={`${tb}/manage/administration`}
                  className={`text-carolina underline-offset-2 hover:underline ${focusRing} rounded-sm`}
                >
                  Administration
                </Link>{" "}
                for editing roster and games.
              </>
            ) : null}
          </p>
        </div>
      </div>

      <div className={manageCard}>
        <SectionHeader icon={<IconBoltGrid className="h-4 w-4" />}>Explore</SectionHeader>
        <div className="mt-4 grid grid-cols-2 items-start gap-3 sm:grid-cols-3 md:grid-cols-4">
          <Link href={`${tb}/roster`} className={actionTile}>
            <ActionTileIcon>
              <IconUsers className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Roster</span>
          </Link>
          <Link href={`${tb}/schedule`} className={actionTile}>
            <ActionTileIcon>
              <IconCalendar className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Schedule</span>
          </Link>
          <Link href={`${tb}/stats`} className={actionTile}>
            <ActionTileIcon>
              <IconChart className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Team stats</span>
          </Link>
          <Link href={`${tb}/gallery`} className={actionTile}>
            <ActionTileIcon>
              <IconImage className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Team hub</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
