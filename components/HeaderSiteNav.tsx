"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = { signedIn: boolean };

function routeActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Utilities-only classes so layout survives cascade (matches working page styles). */
const navWrap =
  "flex w-full min-w-0 flex-wrap items-end justify-start gap-x-2 gap-y-2 border-b border-white/15 pb-1 sm:w-auto sm:justify-end sm:gap-x-3";

const tabBase =
  "-mb-px inline-flex shrink-0 rounded-t-md border border-b-0 border-transparent px-3 py-2 text-sm font-medium text-zinc-400 transition-colors hover:border-white/20 hover:bg-white/5 hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carolina focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900";

const tabActive =
  "border border-white/25 border-b-transparent bg-navy-900 text-carolina hover:border-white/25 hover:bg-navy-900 hover:text-carolina";

export function HeaderSiteNav({ signedIn }: Props) {
  const pathname = usePathname();

  const tabClass = (href: string) => `${tabBase} ${routeActive(pathname, href) ? tabActive : ""}`;

  return (
    <nav className={navWrap}>
      <Link href="/roster" className={tabClass("/roster")}>
        Roster
      </Link>
      <Link href="/schedule" className={tabClass("/schedule")}>
        Schedule
      </Link>
      <Link href="/watch" className={tabClass("/watch")}>
        Watch
      </Link>
      <Link href="/contact" className={tabClass("/contact")}>
        Contact
      </Link>
      <Link href="/stats" className={tabClass("/stats")}>
        Stats
      </Link>
      {signedIn && (
        <Link href="/gallery" className={tabClass("/gallery")}>
          Team hub
        </Link>
      )}
      {signedIn && (
        <Link href="/account" className={tabClass("/account")}>
          Account
        </Link>
      )}
      {signedIn && (
        <Link href="/manage" className={tabClass("/manage")}>
          Manage
        </Link>
      )}
      {signedIn ? (
        <form action="/logout" method="post" className="inline-flex shrink-0 items-end">
          <button type="submit" className="btn-header-ghost">
            Sign out
          </button>
        </form>
      ) : (
        <>
          <Link href="/login" className={tabClass("/login")}>
            Log in
          </Link>
          <Link href="/signup" className="btn-primary btn-on-dark shrink-0 px-3 py-1.5 text-sm">
            Sign up
          </Link>
        </>
      )}
    </nav>
  );
}
