import { buildTeamCalendarIcs } from "@/lib/ics";
import { createTeamScopedPublicClient } from "@/lib/supabase/team-public-data";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ teamSlug: string }> },
) {
  const { teamSlug } = await ctx.params;
  const client = createTeamScopedPublicClient();
  const { data: teamRow } = await client.from("teams").select("id").eq("slug", teamSlug).maybeSingle();
  const teamId = (teamRow as { id: string } | null)?.id;
  if (!teamId) {
    return new Response("Not found", { status: 404 });
  }
  const [{ data: events }, { data: team }] = await Promise.all([
    client
      .from("events")
      .select("id, title, start_at, end_at, location, notes, what_to_bring, arrival_offset_minutes")
      .eq("team_id", teamId)
      .order("start_at", { ascending: true }),
    client.from("team_settings").select("team_name").eq("team_id", teamId).maybeSingle(),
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
