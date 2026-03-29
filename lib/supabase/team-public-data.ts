import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/admin";
import { createPublicAnonClient } from "@/lib/supabase/public-anon-server";

/** Prefer service role for team-scoped public reads (RLS blocks anon on players/events). */
export function createTeamScopedPublicClient(): SupabaseClient {
  const svc = createServiceClient();
  if (svc) return svc;
  return createPublicAnonClient();
}
