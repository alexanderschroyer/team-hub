import { unstable_cache } from "next/cache";
import { createTeamScopedPublicClient } from "@/lib/supabase/team-public-data";
import type { TeamHeaderSettings } from "@/lib/types/team-settings";

async function resolveTeamIdBySlug(slug: string): Promise<string | null> {
  const client = createTeamScopedPublicClient();
  const { data } = await client.from("teams").select("id").eq("slug", slug).maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

export async function getCachedTeamSettingsHeader(teamSlug: string): Promise<TeamHeaderSettings | null> {
  return unstable_cache(
    async () => {
      const client = createTeamScopedPublicClient();
      const teamId = await resolveTeamIdBySlug(teamSlug);
      if (!teamId) return null;
      const { data } = await client.from("team_settings").select("team_name, logo_path").eq("team_id", teamId).maybeSingle();
      return data;
    },
    ["public-team-settings-header", teamSlug],
    { revalidate: 120, tags: ["team-settings", `team-settings-${teamSlug}`] },
  )();
}

export async function getCachedScheduleEvents(teamSlug: string) {
  return unstable_cache(
    async () => {
      const client = createTeamScopedPublicClient();
      const teamId = await resolveTeamIdBySlug(teamSlug);
      if (!teamId) return [];
      const { data } = await client
        .from("events")
        .select(
          "id, title, start_at, end_at, location, type, opponent, notes, what_to_bring, arrival_offset_minutes",
        )
        .eq("team_id", teamId)
        .order("start_at", { ascending: true });
      return data ?? [];
    },
    ["public-schedule-events", teamSlug],
    { revalidate: 120, tags: ["events", `events-${teamSlug}`] },
  )();
}

export async function getCachedRosterPlayers(teamSlug: string) {
  return unstable_cache(
    async () => {
      const client = createTeamScopedPublicClient();
      const teamId = await resolveTeamIdBySlug(teamSlug);
      if (!teamId) return [];
      const { data } = await client
        .from("players")
        .select(
          "id, first_name, last_name, jersey_number, bats, throws_hand, positions, bio, photo_path, roster_photo_consent, sort_order",
        )
        .eq("team_id", teamId)
        .order("sort_order", { ascending: true })
        .order("last_name", { ascending: true });
      return data ?? [];
    },
    ["public-roster-players", teamSlug],
    { revalidate: 120, tags: ["roster", "players", `roster-${teamSlug}`] },
  )();
}
