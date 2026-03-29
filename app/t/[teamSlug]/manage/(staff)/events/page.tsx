import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTeamBySlugPublic } from "@/lib/team-server";

export default async function ManageEventsPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { teamSlug } = await params;
  const team = await getTeamBySlugPublic(teamSlug);
  if (!team) notFound();
  const tb = `/t/${teamSlug}`;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("id, title, start_at, end_at, type, opponent")
    .eq("team_id", team.id)
    .order("start_at", { ascending: true });

  const saved = sp.saved === "1";
  const notify = sp.notify === "1";
  const emOk = typeof sp.em_ok === "string" ? Number(sp.em_ok) : null;
  const emFail = typeof sp.em_fail === "string" ? Number(sp.em_fail) : null;
  const smsOk = typeof sp.sms_ok === "string" ? Number(sp.sms_ok) : null;
  const smsFail = typeof sp.sms_fail === "string" ? Number(sp.sms_fail) : null;
  const warn = typeof sp.warn === "string" ? sp.warn : null;

  const notifySummary =
    saved && notify && emOk !== null && emFail !== null && smsOk !== null && smsFail !== null
      ? `Alerts: ${emOk} email sent, ${emFail} email failed; ${smsOk} SMS sent, ${smsFail} SMS failed.`
      : null;

  return (
    <div className="space-y-4">
      {saved && (
        <div className="space-y-1 rounded-lg bg-zinc-100 px-4 py-2 text-sm text-zinc-900">
          <p>
            Event saved
            {notify ? " — you chose to update the team (alerts were requested)." : "."}
          </p>
          {notifySummary && <p className="text-zinc-700">{notifySummary}</p>}
          {warn && <p className="text-yellow-200">{warn}</p>}
        </div>
      )}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Events</h1>
        <Link href={`${tb}/manage/events/new`} className="btn-primary btn-on-dark">
          New event
        </Link>
      </div>
      <ul className="divide-y divide-zinc-300 rounded-xl surface-light border border-zinc-300 bg-white text-zinc-900 shadow-sm">
        {(events ?? []).map((ev) => (
          <li key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <Link href={`${tb}/manage/events/${ev.id}`} className="font-medium hover:underline">
                {ev.title}
              </Link>
              <p className="text-xs text-zinc-700">
                {new Date(ev.start_at).toLocaleString()} · {ev.type}
                {ev.opponent ? ` · vs ${ev.opponent}` : ""}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
