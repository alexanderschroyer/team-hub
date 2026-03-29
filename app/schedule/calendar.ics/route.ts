import { createClient } from "@supabase/supabase-js";
import { buildTeamCalendarIcs } from "@/lib/ics";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return new Response("Missing Supabase env", { status: 500 });
  }
  const supabase = createClient(url, key);
  const [{ data: events }, { data: team }] = await Promise.all([
    supabase.from("events").select("id, title, start_at, end_at, location, notes").order("start_at", { ascending: true }),
    supabase.from("team_settings").select("team_name").limit(1).maybeSingle(),
  ]);
  const name = team?.team_name ?? "Team schedule";
  const ics = buildTeamCalendarIcs((events ?? []) as Parameters<typeof buildTeamCalendarIcs>[0], name);
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="team-schedule.ics"',
    },
  });
}
