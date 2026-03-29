import { ScheduleCalendarActions } from "@/components/ScheduleCalendarActions";
import { getPublicSiteOrigin } from "@/lib/site-origin";
import { createClient } from "@/lib/supabase/server";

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
};

export default async function SchedulePage() {
  const origin = await getPublicSiteOrigin();
  const absoluteIcsUrl = origin ? `${origin}/schedule/calendar.ics` : null;

  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("id, title, start_at, end_at, location, type, opponent, notes")
    .order("start_at", { ascending: true });

  const list = (events ?? []) as EventRow[];
  const byWeek = new Map<string, EventRow[]>();
  for (const ev of list) {
    const wk = startOfWeekMonday(new Date(ev.start_at)).toISOString();
    const arr = byWeek.get(wk) ?? [];
    arr.push(ev);
    byWeek.set(wk, arr);
  }
  const weekKeys = [...byWeek.keys()].sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-2xl font-bold">Schedule</h1>
        <ScheduleCalendarActions absoluteIcsUrl={absoluteIcsUrl} />
      </div>
      <p className="text-sm text-zinc-300">
        Times shown in your local timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone}).
      </p>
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
                <li key={ev.id} className="rounded-xl surface-light border border-zinc-300 bg-white p-4 text-zinc-900 shadow-sm">
                  <p className="font-semibold">{ev.title}</p>
                  <p className="text-sm text-zinc-800">
                    {new Date(ev.start_at).toLocaleString()} – {new Date(ev.end_at).toLocaleString()}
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
      {!list.length && <p className="text-zinc-400">No events yet.</p>}
    </div>
  );
}
