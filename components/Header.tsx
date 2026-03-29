import Link from "next/link";
import { HeaderSiteNav } from "@/components/HeaderSiteNav";
import type { TeamHeaderSettings } from "@/lib/types/team-settings";

const bucket = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/team-assets`
  : "";

export function Header({
  team,
  teamBasePath,
  sessionUserId,
  showManageNav,
  teamSwitcherOptions,
}: {
  team: TeamHeaderSettings | null;
  teamBasePath: string;
  /** Present when Supabase Auth has a session, even if `profiles` row is missing. */
  sessionUserId: string | null;
  /** Coach/owner tools link in the main header. */
  showManageNav: boolean;
  teamSwitcherOptions?: { slug: string; team_name: string }[];
}) {
  const signedIn = !!sessionUserId;
  const name = team?.team_name ?? "S Ball";
  const logoUrl =
    team?.logo_path && bucket ? `${bucket}/${team.logo_path}` : null;
  return (
    <header className="border-b border-white/10 bg-navy-900">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href={teamBasePath} className="flex shrink-0 items-center gap-3 font-semibold text-zinc-100">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={`${name} logo`} className="h-9 w-9 rounded object-cover" />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded bg-carolina text-sm text-white">
              SB
            </span>
          )}
          {name}
        </Link>
        <HeaderSiteNav
          signedIn={signedIn}
          showManageNav={showManageNav}
          teamBasePath={teamBasePath}
          teamSwitcherOptions={teamSwitcherOptions}
        />
      </div>
    </header>
  );
}
