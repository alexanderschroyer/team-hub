"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items: {
  href: string;
  label: string;
  staffOnly?: boolean;
  ownerOnly?: boolean;
  exact?: boolean;
}[] = [
  { href: "/manage", label: "Dashboard", exact: true },
  { href: "/manage/administration", label: "Administration", staffOnly: true, exact: true },
  { href: "/manage/players", label: "Players", staffOnly: true },
  { href: "/manage/events", label: "Events", staffOnly: true },
  { href: "/manage/games", label: "Games", staffOnly: true },
  { href: "/manage/guardians", label: "Guardians", staffOnly: true },
  { href: "/manage/staff", label: "Staff", ownerOnly: true },
  { href: "/manage/settings", label: "Team settings", staffOnly: true },
];

function routeActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href || pathname === `${href}/`;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const navWrap =
  "flex w-full min-w-0 flex-wrap items-end gap-x-2 gap-y-2 border-b border-zinc-600/40 pb-1 sm:gap-x-3";

const tabBase =
  "-mb-px inline-flex shrink-0 rounded-t-md border border-b-0 border-transparent px-3 py-2 text-sm font-medium text-zinc-400 transition-colors hover:border-zinc-600/50 hover:bg-zinc-800/40 hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carolina focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950";

const tabActive =
  "border border-zinc-500/60 border-b-transparent bg-navy-900 text-carolina hover:border-zinc-500/60 hover:bg-navy-900 hover:text-carolina";

export function ManageNavTabs({ isStaff, isOwner }: { isStaff: boolean; isOwner: boolean }) {
  const pathname = usePathname();
  return (
    <nav className={navWrap}>
      {items
        .filter((i) => {
          if (i.ownerOnly && !isOwner) return false;
          if (i.staffOnly && !isStaff) return false;
          return true;
        })
        .map((item) => {
          const active = routeActive(pathname, item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${tabBase} ${active ? tabActive : ""}`}
            >
              {item.label}
            </Link>
          );
        })}
    </nav>
  );
}
