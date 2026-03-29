import { NextResponse } from "next/server";
import { readPublicSupabaseEnv } from "@/lib/supabase/public-env";

/** Dev-only: verify env shape and server-side connectivity to Supabase Auth. */
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const env = readPublicSupabaseEnv();
  if (!env.ok) {
    return NextResponse.json({
      ok: false,
      issues: env.issues,
      hint: "Fix .env.local, then fully restart `npm run dev` (env is baked in at dev server start).",
    });
  }

  try {
    const r = await fetch(`${env.url}/auth/v1/health`, {
      headers: {
        apikey: env.anonKey,
        Authorization: `Bearer ${env.anonKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    let body: unknown = null;
    try {
      body = await r.json();
    } catch {
      body = null;
    }
    return NextResponse.json({
      ok: r.ok,
      authHttpStatus: r.status,
      authHealth: body,
      summary: r.ok
        ? "Server can reach Supabase Auth. If the browser still shows Load failed, the problem is likely browser/network (Safari, VPN, Private Relay, or blocked third-party requests), not .env on the server."
        : "Supabase returned a non-success status. Check the project is not paused and the anon key belongs to this project URL.",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({
      ok: false,
      issues: [`Could not reach ${env.url}/auth/v1/health: ${msg}`],
      hint: "DNS/firewall/VPN, paused Supabase project, or wrong URL. Confirm the project is running in the Supabase dashboard.",
    });
  }
}
