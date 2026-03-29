import { ScheduleCalendarActions } from "@/components/ScheduleCalendarActions";
import { ScheduleEventContributions } from "@/components/ScheduleEventContributions";
import { ScheduleEventRsvp } from "@/components/ScheduleEventRsvp";
import { formatEventRange } from "@/lib/format-event-range";
import { getCachedScheduleEvents } from "@/lib/cached-public-data";
import {
  fetchContributionsForEventIds,
  type ContributionsBundle,
} from "@/lib/event-contributions-data";
import { getPublicSiteOrigin } from "@/lib/site-origin";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getTeamBySlugPublic } from "@/lib/team-server";

function startOfWeekMonday(d: Date) {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

function weekLabel(weekStart: Date) {
  const end = new Date(weekStart);
  end.setDate(end.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  return `${weekStart.toLocaleDateString(undefined, opts)} – ${end.toLocaleDateString(undefined, opts)}`;
}

type EventRow = {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  location: string;
  type: string;
  opponent: string | null;
  notes: string | null;
  what_to_bring: string | null;
  arrival_offset_minutes: number | null;
};

export default async function SchedulePage({ params }: { params: Promise<{ teamSlug: string }> }) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  const origin = await getPublicSiteOrigin();
  const icsPath = `/t/${teamSlug}/schedule/calendar.ics`;
  const absoluteIcsUrl = origin ? `${origin}${icsPath}` : null;

  const events = await getCachedScheduleEvents(teamSlug);
  const list = events as EventRow[];

  const user = await getSessionUser();
  let rsvpPlayers: { id: string; first_name: string }[] = [];
  const rsvpInitial: Record<string, Record<string, "in" | "out" | "maybe">> = {};
  let contributionsBundle: ContributionsBundle = { slotsByEventId: {}, claimDisplayBySlotId: {} };
  let isTeamParticipant = false;

  if (user && team) {
    const supabase = await createClient();
    const { data: isParticipant } = await supabase.rpc("is_team_participant", { p_team_id: team.id });
    isTeamParticipant = !!isParticipant;
    if (isParticipant && list.length > 0) {
      contributionsBundle = await fetchContributionsForEventIds(
        supabase,
        list.map((e) => e.id),
      );
    }
    if (isParticipant) {
      const { data: gRows } = await supabase
        .from("player_guardians")
        .select("player_id")
        .eq("user_id", user.id)
        .eq("status", "approved");
      const pids = [...new Set((gRows ?? []).map((g) => g.player_id))];
      if (pids.length && list.length) {
        const { data: pls } = await supabase
          .from("players")
          .select("id, first_name")
          .in("id", pids)
          .eq("team_id", team.id)
          .eq("is_archived", false);
        rsvpPlayers = pls ?? [];
        const eids = list.map((e) => e.id);
        const { data: rsvps } = await supabase
          .from("event_rsvps")
          .select("event_id, player_id, status")
          .in("event_id", eids)
          .in("player_id", pids);
        for (const r of rsvps ?? []) {
          if (r.status !== "in" && r.status !== "out" && r.status !== "maybe") continue;
          if (!rsvpInitial[r.event_id]) rsvpInitial[r.event_id] = {};
          rsvpInitial[r.event_id][r.player_id] = r.status;
        }
      }
    }
  }

  const byWeek = new Map<string, EventRow[]>();
  for (const ev of list) {
    const wk = startOfWeekMonday(new Date(ev.start_at)).toISOString();
    const arr = byWeek.get(wk) ?? [];
    arr.push(ev);
    byWeek.set(wk, arr);
  }
  const weekKeys = [...byWeek.keys()].sort();

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
        <div>
          <h1 className="text-2xl font-bold">Schedule</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-300">
            Times shown in your local timezone ({tz}).
          </p>
        </div>
        <div className="w-full shrink-0 lg:max-w-md">
          <ScheduleCalendarActions absoluteIcsUrl={absoluteIcsUrl} icsPath={icsPath} />
        </div>
      </div>
      {weekKeys.map((wk) => {
        const start = new Date(wk);
        const evs = byWeek.get(wk) ?? [];
        return (
          <section key={wk} className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
              Week of {weekLabel(start)}
            </h2>
            <ul className="space-y-3">
              {evs.map((ev) => {
                const mapHref =
                  ev.location?.trim() &&
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.location.trim())}`;
                return (
                  <li
                    key={ev.id}
                    className="rounded-xl surface-light border border-zinc-200/90 bg-white p-4 text-zinc-900 shadow-md ring-1 ring-navy-900/8"
                  >
                    <p className="font-semibold">{ev.title}</p>
                    <p className="text-sm text-zinc-800">
                      {formatEventRange(ev.start_at, ev.end_at)}
                    </p>
                    {ev.location?.trim() ? (
                      <p className="text-sm text-zinc-800">
                        {mapHref ? (
                          <a href={mapHref} className="text-carolina underline" target="_blank" rel="noopener noreferrer">
                            {ev.location.trim()}
                          </a>
                        ) : (
                          ev.location.trim()
                        )}
                      </p>
                    ) : null}
                    {ev.arrival_offset_minutes != null && ev.arrival_offset_minutes > 0 ? (
                      <p className="text-sm text-zinc-700">Arrive ~{ev.arrival_offset_minutes} min early</p>
                    ) : null}
                    {ev.what_to_bring?.trim() ? (
                      <p className="text-sm text-zinc-700">
                        <span className="font-medium text-zinc-800">Bring:</span> {ev.what_to_bring.trim()}
                      </p>
                    ) : null}
                    {ev.opponent ? <p className="text-sm text-zinc-800">vs {ev.opponent}</p> : null}
                    <span className="mt-1 inline-block rounded bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-700">
                      {ev.type}
                    </span>
                    {ev.notes ? <p className="mt-2 text-sm text-zinc-700">{ev.notes}</p> : null}
                    {user && isTeamParticipant ? (
                      <ScheduleEventContributions
                        teamSlug={teamSlug}
                        slots={(contributionsBundle.slotsByEventId[ev.id] ?? []).map((s) => ({
                          id: s.id,
                          label: s.label,
                        }))}
                        claimBySlotId={contributionsBundle.claimDisplayBySlotId}
                        currentUserId={user.id}
                        canInteract={isTeamParticipant}
                        variant="schedule"
                      />
                    ) : null}
                    {rsvpPlayers.length > 0 ? (
                      <ScheduleEventRsvp
                        eventId={ev.id}
                        teamSlug={teamSlug}
                        players={rsvpPlayers}
                        initialByPlayer={rsvpInitial[ev.id] ?? {}}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!list.length ? (
        <div
          className="rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-12 text-center shadow-inner ring-1 ring-white/5"
          role="status"
        >
          <p className="font-medium text-zinc-200">No events yet</p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
            When coaches add games and practices, they will appear here. Check back soon or ask your team staff for
            updates.
          </p>
        </div>
      ) : null}
    </div>
  );
}
