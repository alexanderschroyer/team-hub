import Link from "next/link";
import type { ReactNode } from "react";
import {
  IconBoltGrid,
  IconChart,
  IconCog,
  IconDiamond,
  IconEvents,
  IconField,
  IconImage,
  IconPulse,
  IconShield,
  IconUsers,
} from "@/components/manage/ManageDashboardIcons";

const manageHero =
  "relative overflow-hidden rounded-xl border border-carolina/35 bg-gradient-to-br from-navy-900 via-navy-900 to-navy-800 p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)] ring-1 ring-white/10";

const manageCard =
  "rounded-xl border border-zinc-600/25 bg-gradient-to-br from-navy-800/35 to-navy-950/50 p-5 shadow-[0_20px_50px_-28px_rgba(0,0,0,0.55)] ring-1 ring-white/5 backdrop-blur-sm";

const venueCalloutCard =
  "rounded-xl border border-amber-600/35 bg-gradient-to-br from-amber-950/35 to-navy-950/50 p-5 shadow-[0_20px_50px_-28px_rgba(0,0,0,0.55)] ring-1 ring-amber-500/10 backdrop-blur-sm";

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

export function ManageAdministrationHome({
  teamBasePath,
  teamName,
  isOwner,
  unlabeledVenueCompletedCount,
  pendingGuardians,
  gamesNeedingAttention,
}: {
  teamBasePath: string;
  teamName: string;
  isOwner: boolean;
  unlabeledVenueCompletedCount: number;
  pendingGuardians: number;
  gamesNeedingAttention: number;
}) {
  const m = `${teamBasePath}/manage`;
  return (
    <div className="space-y-8">
      <div className={manageHero}>
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-carolina/15 blur-2xl" />
        <p className="text-xs font-medium uppercase tracking-wider text-carolina">Administration</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-50">{teamName}</h1>
        <p className="mt-2 max-w-xl text-sm text-zinc-400">
          Coach and staff tools: roster, schedule, games, guardians, and team settings. Families use Dashboard in the main
          menu and public pages for schedule and stats.
        </p>
      </div>

      {unlabeledVenueCompletedCount > 0 ? (
        <div className={venueCalloutCard}>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-200/90">Venue labels</h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-300">
            {unlabeledVenueCompletedCount} finished game{unlabeledVenueCompletedCount === 1 ? "" : "s"} have scores but
            no home/away. Add venue on each game so splits stay accurate.
          </p>
          <Link
            href={`${m}/games`}
            className={`mt-4 inline-flex text-sm font-medium text-carolina underline-offset-2 hover:underline ${focusRing} rounded-sm`}
          >
            Open games
          </Link>
        </div>
      ) : null}

      <div className={manageCard}>
        <SectionHeader icon={<IconPulse className="h-4 w-4" />}>Team operations</SectionHeader>
        <div className="mt-4 rounded-lg bg-navy-950/40 p-3 ring-1 ring-white/5">
          <dl className="space-y-0 text-sm">
            <div className="flex items-center justify-between gap-3 border-b border-zinc-700/35 py-3 first:pt-0">
              <dt className="text-zinc-400">Pending guardians</dt>
              <dd
                className={`text-xl font-semibold tabular-nums ${pendingGuardians > 0 ? "text-amber-300" : "text-zinc-300"}`}
              >
                {pendingGuardians}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3 last:pb-0">
              <dt className="text-zinc-400">Games needing attention</dt>
              <dd
                className={`text-xl font-semibold tabular-nums ${gamesNeedingAttention > 0 ? "text-amber-300" : "text-zinc-300"}`}
              >
                {gamesNeedingAttention}
              </dd>
            </div>
          </dl>
        </div>
        {pendingGuardians > 0 ? (
          <Link
            href={`${m}/guardians`}
            className={`mt-4 inline-block text-sm font-medium text-amber-200 underline-offset-2 hover:underline ${focusRing} rounded-sm`}
          >
            Review requests
          </Link>
        ) : (
          <p className="mt-3 text-xs text-zinc-500">No guardian approvals waiting.</p>
        )}
        {gamesNeedingAttention > 0 ? (
          <p className="mt-4 text-xs text-zinc-400">
            <Link
              href={`${m}/games`}
              className={`text-carolina underline-offset-2 hover:underline ${focusRing} rounded-sm`}
            >
              Open games
            </Link>{" "}
            to add scores or venue labels.
          </p>
        ) : null}
      </div>

      <div className={manageCard}>
        <SectionHeader icon={<IconBoltGrid className="h-4 w-4" />}>Quick actions</SectionHeader>
        <div className="mt-4 grid grid-cols-2 items-start gap-3 sm:grid-cols-3 md:grid-cols-4">
          <Link href={`${m}/players`} className={actionTile}>
            <ActionTileIcon>
              <IconUsers className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Players</span>
          </Link>
          <Link href={`${m}/field`} className={actionTile}>
            <ActionTileIcon>
              <IconDiamond className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Field</span>
          </Link>
          <Link href={`${m}/games`} className={actionTile}>
            <ActionTileIcon>
              <IconField className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Games</span>
          </Link>
          <Link href={`${m}/events`} className={actionTile}>
            <ActionTileIcon>
              <IconEvents className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Events</span>
          </Link>
          <Link href={`${teamBasePath}/stats`} className={actionTile}>
            <ActionTileIcon>
              <IconChart className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Team stats</span>
          </Link>
          <Link href={`${teamBasePath}/gallery`} className={actionTile}>
            <ActionTileIcon>
              <IconImage className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Team hub</span>
          </Link>
          <Link href={`${m}/settings`} className={actionTile}>
            <ActionTileIcon>
              <IconCog className="h-4 w-4 shrink-0" />
            </ActionTileIcon>
            <span>Team settings</span>
          </Link>
          {isOwner ? (
            <Link href={`${m}/staff`} className={actionTile}>
              <ActionTileIcon>
                <IconShield className="h-4 w-4 shrink-0" />
              </ActionTileIcon>
              <span>Staff</span>
            </Link>
          ) : null}
        </div>
        {isOwner ? (
          <p className="mt-5 border-t border-zinc-700/35 pt-4 text-xs text-zinc-500">
            As owner, you can promote users to staff under{" "}
            <Link
              href={`${m}/staff`}
              className={`font-medium text-carolina underline-offset-2 hover:underline ${focusRing} rounded-sm`}
            >
              Manage → Staff
            </Link>
            .
          </p>
        ) : null}
      </div>
    </div>
  );
}
