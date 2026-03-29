"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type TeamOption = { slug: string; team_name: string };

type Props = {
  signedIn: boolean;
  showManageNav: boolean;
  teamBasePath: string;
  teamSwitcherOptions?: TeamOption[];
};

function routeActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

const tabBase =
  "-mb-px inline-flex shrink-0 rounded-t-md border border-b-0 border-transparent px-3 py-2 text-sm font-medium text-zinc-400 transition-colors hover:border-white/20 hover:bg-white/5 hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carolina focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900";

const tabActive =
  "border border-white/25 border-b-transparent bg-navy-900 text-carolina hover:border-white/25 hover:bg-navy-900 hover:text-carolina";

export function HeaderSiteNav({ signedIn, showManageNav, teamBasePath, teamSwitcherOptions }: Props) {
  const pathname = usePathname();
  const tabClass = (href: string) => `${tabBase} ${routeActive(pathname, href) ? tabActive : ""}`;
  const tb = teamBasePath;

  return (
    <nav className="flex w-full min-w-0 flex-nowrap items-end justify-start gap-x-3 overflow-x-auto border-b border-white/15 pb-1 [scrollbar-width:thin] [-webkit-overflow-scrolling:touch] sm:w-auto sm:flex-1 sm:justify-end">
      {teamSwitcherOptions && teamSwitcherOptions.length > 1 ? (
        <label className="flex min-w-0 items-center gap-2 text-xs text-zinc-500">
          <span className="sr-only">Team</span>
          <select
            className="max-w-[10rem] rounded-md border border-white/15 bg-navy-900 px-2 py-1.5 text-sm text-zinc-200"
            value={tb.replace(/^\/t\//, "")}
            onChange={(e) => {
              const next = e.target.value;
              const pathAfterTeam = pathname.replace(/^\/t\/[^/]+/, "") || "/";
              window.location.href = `/t/${next}${pathAfterTeam === "/" ? "" : pathAfterTeam}`;
            }}
          >
            {teamSwitcherOptions.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.team_name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {signedIn ? (
        <Link href={`${tb}/dashboard`} className={tabClass(`${tb}/dashboard`)}>
          Dashboard
        </Link>
      ) : null}
      <Link href={`${tb}/roster`} className={tabClass(`${tb}/roster`)}>
        Roster
      </Link>
      <Link href={`${tb}/schedule`} className={tabClass(`${tb}/schedule`)}>
        Schedule
      </Link>
      <Link href={`${tb}/watch`} className={tabClass(`${tb}/watch`)}>
        Watch
      </Link>
      <Link href="/contact" className={tabClass("/contact")}>
        Contact
      </Link>
      <Link href={`${tb}/stats`} className={tabClass(`${tb}/stats`)}>
        Stats
      </Link>
      {signedIn && (
        <Link href={`${tb}/gallery`} className={tabClass(`${tb}/gallery`)} title="Photos, videos, and team chat">
          Team hub
        </Link>
      )}
      {signedIn && (
        <Link href="/account" className={tabClass("/account")}>
          Account
        </Link>
      )}
      {signedIn ? (
        showManageNav ? (
          <div className="inline-flex shrink-0 flex-nowrap items-end gap-3">
            <Link href={`${tb}/manage`} className={tabClass(`${tb}/manage`)}>
              Manage
            </Link>
            <form action="/logout" method="post" className="inline-flex shrink-0 items-end">
              <button type="submit" className="btn-header-ghost">
                Sign out
              </button>
            </form>
          </div>
        ) : (
          <form action="/logout" method="post" className="inline-flex shrink-0 items-end">
            <button type="submit" className="btn-header-ghost">
              Sign out
            </button>
          </form>
        )
      ) : null}
      {!signedIn ? (
        <>
          <Link href="/login" className={tabClass("/login")}>
            Log in
          </Link>
          <Link href="/signup" className="btn-primary btn-on-dark shrink-0 px-3 py-1.5 text-sm">
            Sign up
          </Link>
        </>
      ) : null}
    </nav>
  );
}
