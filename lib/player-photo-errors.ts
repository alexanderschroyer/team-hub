/** Short message for redirect query strings when session Storage RLS fails (see persistPlayerPhoto). */
export const SHORT_STORAGE_RLS_SESSION_HINT =
  "Photo upload blocked (Storage RLS). Add SUPABASE_SERVICE_ROLE_KEY (service_role JWT) to .env.local or run supabase/snippets/fix_player_photo_rls.sql in Supabase. See supabase/snippets/verify_player_photo_storage.sql to verify the project.";

export type PlayerPhotoFailureStage = "storage" | "database";

export type FriendlyPlayerPhotoOpts = {
  /** True when the request used SUPABASE_SERVICE_ROLE_KEY (bypasses normal RLS). */
  usedServiceRole: boolean;
};

/** Actionable copy when Supabase Storage or PostgREST returns an RLS violation. */
export function friendlyPlayerPhotoError(
  stage: PlayerPhotoFailureStage,
  message: string,
  opts?: FriendlyPlayerPhotoOpts,
): string {
  const raw = message ?? "";
  if (!raw.toLowerCase().includes("row-level security")) return raw;

  if (opts?.usedServiceRole) {
    return `${stage === "storage" ? "Storage" : "Database"} still returned RLS while using the service role. Confirm SUPABASE_SERVICE_ROLE_KEY is the service_role JWT from the same Supabase project as NEXT_PUBLIC_SUPABASE_URL. ${raw}`;
  }

  const hint =
    stage === "storage"
      ? "Storage blocked the file (RLS). Fix the project: run supabase/snippets/fix_player_photo_rls.sql (or migrations 00003 and 00007). Or set SUPABASE_SERVICE_ROLE_KEY in .env.local so local/server uploads use the service role (see .env.local.example)."
      : "Could not save photo_path (RLS). Run supabase/snippets/fix_player_photo_rls.sql or migration 00003, or set SUPABASE_SERVICE_ROLE_KEY in .env.local.";
  return `${hint} ${raw}`;
}
