import { ScheduleCalendarActions } from "@/components/ScheduleCalendarActions";
import { formatEventRange } from "@/lib/format-event-range";
import { getPublicSiteOrigin } from "@/lib/site-origin";
import { getCachedScheduleEvents } from "@/lib/cached-public-data";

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

export const revalidate = 120;

type EventRow = {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  location: string;
  type: string;
  opponent: string | null;
  notes: string | null;
};

export default async function SchedulePage() {
  const origin = await getPublicSiteOrigin();
  const absoluteIcsUrl = origin ? `${origin}/schedule/calendar.ics` : null;

  const events = await getCachedScheduleEvents();
  const list = events as EventRow[];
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
          <ScheduleCalendarActions absoluteIcsUrl={absoluteIcsUrl} />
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
              {evs.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-xl surface-light border border-zinc-200/90 bg-white p-4 text-zinc-900 shadow-md ring-1 ring-navy-900/8"
                >
                  <p className="font-semibold">{ev.title}</p>
                  <p className="text-sm text-zinc-800">
                    {formatEventRange(ev.start_at, ev.end_at)}
                  </p>
                  {ev.location ? <p className="text-sm text-zinc-800">{ev.location}</p> : null}
                  {ev.opponent ? <p className="text-sm text-zinc-800">vs {ev.opponent}</p> : null}
                  <span className="mt-1 inline-block rounded bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-700">
                    {ev.type}
                  </span>
                  {ev.notes ? <p className="mt-2 text-sm text-zinc-700">{ev.notes}</p> : null}
                </li>
              ))}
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
