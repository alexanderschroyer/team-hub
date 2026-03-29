import { buildTeamCalendarIcs } from "@/lib/ics";
import { createServiceClient } from "@/lib/supabase/admin";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!UUID_RE.test(token)) {
    return new Response("Not found", { status: 404 });
  }

  const service = createServiceClient();
  if (!service) {
    return new Response("Server misconfigured", { status: 500 });
  }

  const { data: prof } = await service.from("profiles").select("id").eq("calendar_feed_token", token).maybeSingle();
  if (!prof) {
    return new Response("Not found", { status: 404 });
  }

  const uid = (prof as { id: string }).id;

  const { data: staffTeams } = await service.from("team_members").select("team_id").eq("user_id", uid);
  const { data: guardianRows } = await service
    .from("player_guardians")
    .select("player_id")
    .eq("user_id", uid)
    .eq("status", "approved");

  const teamIds = new Set<string>();
  for (const r of staffTeams ?? []) teamIds.add((r as { team_id: string }).team_id);
  const guardianPlayerIds = [...new Set((guardianRows ?? []).map((g) => (g as { player_id: string }).player_id))];
  if (guardianPlayerIds.length) {
    const { data: gPlayers } = await service.from("players").select("team_id").in("id", guardianPlayerIds);
    for (const p of gPlayers ?? []) {
      const tid = (p as { team_id: string }).team_id;
      if (tid) teamIds.add(tid);
    }
  }

  const ids = [...teamIds];
  if (ids.length === 0) {
    return new Response("No teams", { status: 404 });
  }

  const { data: events } = await service
    .from("events")
    .select("id, title, start_at, end_at, location, notes, what_to_bring, arrival_offset_minutes")
    .in("team_id", ids)
    .order("start_at", { ascending: true });

  const { data: settings } = await service.from("team_settings").select("team_name").in("team_id", ids);
  const settingsList = settings ?? [];
  const name =
    settingsList.length === 1
      ? ((settingsList[0] as { team_name: string }).team_name ?? "Team")
      : "All my teams";

  const ics = buildTeamCalendarIcs((events ?? []) as Parameters<typeof buildTeamCalendarIcs>[0], name);
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="team-schedule.ics"',
      "Cache-Control": "private, max-age=300",
    },
  });
}
