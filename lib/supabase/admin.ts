import { createClient } from "@supabase/supabase-js";

function serviceRoleEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const raw = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  const key = raw.replace(/^["']|["']$/g, "");
  return { url, key };
}

/** Non-null when the service client cannot be built; safe to log in development (no secret values). */
export function serviceClientEnvIssue(): string | null {
  const { url, key } = serviceRoleEnv();
  if (!url) return "NEXT_PUBLIC_SUPABASE_URL is missing or empty in .env.local.";
  if (!key) return "SUPABASE_SERVICE_ROLE_KEY is missing or empty in .env.local.";
  const parts = key.split(".");
  if (parts.length !== 3) {
    return "SUPABASE_SERVICE_ROLE_KEY must be the full service_role JWT from Supabase Dashboard → Settings → API (three dot-separated segments). Placeholders like your_service_role_key are ignored.";
  }
  return null;
}

export function createServiceClient() {
  const { url, key } = serviceRoleEnv();
  if (!url || !key) return null;
  if (key.split(".").length !== 3) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
