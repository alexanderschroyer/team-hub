import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { DEFAULT_TEAM_SLUG } from "@/lib/team-defaults";

const LEGACY_PATH_PREFIXES = [
  "/manage",
  "/dashboard",
  "/roster",
  "/schedule",
  "/stats",
  "/gallery",
  "/watch",
] as const;

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const slugMatch = pathname.match(/^\/t\/([^/]+)/);
  const teamSlug = slugMatch?.[1]?.trim();

  const res = await updateSession(request);

  if (!teamSlug) {
    for (const prefix of LEGACY_PATH_PREFIXES) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
        const url = request.nextUrl.clone();
        url.pathname = `/t/${DEFAULT_TEAM_SLUG}${pathname}`;
        const redir = NextResponse.redirect(url);
        for (const c of res.cookies.getAll()) {
          redir.cookies.set(c.name, c.value);
        }
        return redir;
      }
    }
  }

  res.headers.set("x-sball-team-slug", teamSlug ?? DEFAULT_TEAM_SLUG);
  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
