import "server-only";

import { notFound, redirect } from "next/navigation";
import { requireSignedIn } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createPublicAnonClient } from "@/lib/supabase/public-anon-server";
import type { SupabaseClient } from "@supabase/supabase-js";

export type TeamRow = {
  id: string;
  slug: string;
  league_id: string | null;
  is_public: boolean;
};

export async function getTeamBySlug(
  supabase: SupabaseClient,
  slug: string,
): Promise<TeamRow | null> {
  const { data, error } = await supabase.from("teams").select("id, slug, league_id, is_public").eq("slug", slug).maybeSingle();
  if (error || !data) return null;
  return data as TeamRow;
}

/** Resolve team by slug using anon client (works without session). */
export async function getTeamBySlugPublic(slug: string): Promise<TeamRow | null> {
  const supabase = createPublicAnonClient();
  return getTeamBySlug(supabase, slug);
}

export async function requireTeamRow(slug: string): Promise<TeamRow> {
  const team = await getTeamBySlugPublic(slug);
  if (!team) {
    throw new Error("Team not found");
  }
  return team;
}

export async function isStaffOfTeam(userId: string, teamId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_members")
    .select("role")
    .eq("team_id", teamId)
    .eq("user_id", userId)
    .maybeSingle();
  // #region agent log
  if (error) {
    fetch("http://127.0.0.1:7708/ingest/1ba06673-efb5-4c4b-bcea-7f1e63c84548", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "0fe44a" },
      body: JSON.stringify({
        sessionId: "0fe44a",
        runId: "pre-verify",
        hypothesisId: "H1",
        location: "lib/team-server.ts:isStaffOfTeam",
        message: "team_members query error",
        data: { code: error.code, msg: error.message?.slice(0, 240) },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  }
  // #endregion
  return data?.role === "staff" || data?.role === "owner";
}

export async function requireStaffForTeamSlug(slug: string) {
  const profile = await requireSignedIn();
  const team = await getTeamBySlugPublic(slug);
  if (!team) notFound();
  if (profile.role === "owner") return { profile, team } as const;
  const ok = await isStaffOfTeam(profile.id, team.id);
  if (!ok) redirect(`/t/${slug}/dashboard`);
  return { profile, team } as const;
}

export function teamSlugFromForm(formData: FormData): string | null {
  const raw = formData.get("team_slug");
  return typeof raw === "string" && raw.trim() ? raw.trim() : null;
}

/** Teams the user may switch to (staff or approved guardian). */
export async function listTeamsForUser(userId: string): Promise<{ slug: string; team_name: string }[]> {
  const supabase = await createClient();
  const { data: staffTeams, error: staffTmErr } = await supabase.from("team_members").select("team_id").eq("user_id", userId);
  // #region agent log
  if (staffTmErr) {
    fetch("http://127.0.0.1:7708/ingest/1ba06673-efb5-4c4b-bcea-7f1e63c84548", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "0fe44a" },
      body: JSON.stringify({
        sessionId: "0fe44a",
        runId: "pre-verify",
        hypothesisId: "H1",
        location: "lib/team-server.ts:listTeamsForUser",
        message: "team_members list error",
        data: { code: staffTmErr.code, msg: staffTmErr.message?.slice(0, 240) },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  } else {
    fetch("http://127.0.0.1:7708/ingest/1ba06673-efb5-4c4b-bcea-7f1e63c84548", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "0fe44a" },
      body: JSON.stringify({
        sessionId: "0fe44a",
        runId: "pre-verify",
        hypothesisId: "H1",
        location: "lib/team-server.ts:listTeamsForUser",
        message: "team_members list ok",
        data: { rowCount: staffTeams?.length ?? 0 },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  }
  // #endregion
  const { data: guardianRows } = await supabase
    .from("player_guardians")
    .select("players(team_id)")
    .eq("user_id", userId)
    .eq("status", "approved");

  const teamIds = new Set<string>();
  for (const r of staffTeams ?? []) teamIds.add((r as { team_id: string }).team_id);
  for (const r of guardianRows ?? []) {
    const pl = (r as { players: { team_id: string } | { team_id: string }[] | null }).players;
    if (Array.isArray(pl)) {
      for (const p of pl) {
        if (p?.team_id) teamIds.add(p.team_id);
      }
    } else if (pl?.team_id) {
      teamIds.add(pl.team_id);
    }
  }
  if (teamIds.size === 0) return [];

  const ids = [...teamIds];
  const { data: teams } = await supabase.from("teams").select("id, slug").in("id", ids);
  const { data: settings } = await supabase.from("team_settings").select("team_id, team_name").in("team_id", ids);
  const nameByTeam = new Map((settings ?? []).map((s) => [(s as { team_id: string }).team_id, (s as { team_name: string }).team_name]));
  const out: { slug: string; team_name: string }[] = [];
  for (const t of teams ?? []) {
    const row = t as { id: string; slug: string };
    out.push({ slug: row.slug, team_name: nameByTeam.get(row.id) ?? row.slug });
  }
  return out.sort((a, b) => a.team_name.localeCompare(b.team_name));
}
