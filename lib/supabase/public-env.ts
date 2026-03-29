export type PublicSupabaseEnv =
  | { ok: true; url: string; anonKey: string }
  | { ok: false; issues: string[] };

/**
 * Reads NEXT_PUBLIC_* Supabase settings (inlined on client at build time).
 * Catches common copy-paste mistakes from .env.local.example.
 */
export function readPublicSupabaseEnv(): PublicSupabaseEnv {
  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
  const issues: string[] = [];

  if (!rawUrl) issues.push("NEXT_PUBLIC_SUPABASE_URL is empty.");
  if (!anonKey) issues.push("NEXT_PUBLIC_SUPABASE_ANON_KEY is empty.");

  const url = rawUrl.replace(/\/+$/, "");

  if (rawUrl && /your_project/i.test(url)) {
    issues.push(
      'NEXT_PUBLIC_SUPABASE_URL still contains "your_project"; replace it with your real host from Supabase → Project Settings → API (e.g. https://abcdxyz…supabase.co).'
    );
  }
  if (anonKey === "your_anon_key") {
    issues.push(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY is still the example value; paste the full anon (public) JWT from Supabase → Project Settings → API."
    );
  }
  if (anonKey.startsWith("eyJ") && anonKey.includes("...")) {
    issues.push(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY looks truncated (contains …); paste the entire key with no ellipsis."
    );
  }
  if (anonKey.length > 0 && anonKey !== "your_anon_key" && anonKey.length < 120) {
    issues.push("NEXT_PUBLIC_SUPABASE_ANON_KEY is too short to be a valid Supabase JWT.");
  }
  if (url && !/^https:\/\//i.test(url)) {
    issues.push("NEXT_PUBLIC_SUPABASE_URL must use https://");
  }

  if (issues.length) return { ok: false, issues };
  return { ok: true, url, anonKey };
}

export function requirePublicSupabaseEnv(): { url: string; anonKey: string } {
  const r = readPublicSupabaseEnv();
  if (!r.ok) {
    throw new Error(`${r.issues.join(" ")} After editing .env.local, stop and restart \`next dev\` so Next.js picks up changes.`);
  }
  return r;
}
