import { unstable_cache } from "next/cache";
import { createPublicAnonClient } from "@/lib/supabase/public-anon-server";
import type { TeamHeaderSettings } from "@/lib/types/team-settings";

export const getCachedTeamSettingsHeader = unstable_cache(
  async (): Promise<TeamHeaderSettings | null> => {
    const supabase = createPublicAnonClient();
    const { data } = await supabase.from("team_settings").select("team_name, logo_path").limit(1).maybeSingle();
    return data;
  },
  ["public-team-settings-header"],
  { revalidate: 120, tags: ["team-settings"] },
);

export const getCachedScheduleEvents = unstable_cache(
  async () => {
    const supabase = createPublicAnonClient();
    const { data } = await supabase
      .from("events")
      .select("id, title, start_at, end_at, location, type, opponent, notes")
      .order("start_at", { ascending: true });
    return data ?? [];
  },
  ["public-schedule-events"],
  { revalidate: 120, tags: ["events"] },
);

export const getCachedRosterPlayers = unstable_cache(
  async () => {
    const supabase = createPublicAnonClient();
    const { data } = await supabase
      .from("players")
      .select("id, first_name, last_name, jersey_number, bats, throws_hand, positions, bio, photo_path, sort_order")
      .order("sort_order", { ascending: true })
      .order("last_name", { ascending: true });
    return data ?? [];
  },
  ["public-roster-players"],
  { revalidate: 120, tags: ["roster", "players"] },
);
