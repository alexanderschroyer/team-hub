import "server-only";

import { headers } from "next/headers";
import { DEFAULT_TEAM_SLUG } from "@/lib/team-defaults";

export async function getTeamSlugFromHeaders(): Promise<string> {
  const h = await headers();
  return h.get("x-sball-team-slug")?.trim() || DEFAULT_TEAM_SLUG;
}
