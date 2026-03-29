import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { createClient } from "@/lib/supabase/server";
import { getProfile, getSessionUser } from "@/lib/auth";
import { getCachedTeamSettingsHeader } from "@/lib/cached-public-data";
import { DEFAULT_TEAM_SLUG } from "@/lib/team-defaults";
import type { TeamHeaderSettings } from "@/lib/types/team-settings";
import { getTeamSlugFromHeaders } from "@/lib/headers-team-slug";
import { getTeamBySlug, isStaffOfTeam, listTeamsForUser } from "@/lib/team-server";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  applicationName: "S Ball",
  title: "S Ball — Team site",
  description: "Travel softball team roster, schedule, and stats",
  appleWebApp: {
    capable: true,
    title: "S Ball",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a1628",
  colorScheme: "dark",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  let team: TeamHeaderSettings | null = null;
  let sessionUserId: string | null = null;
  let showManageNav = false;
  let teamSwitcherOptions: { slug: string; team_name: string }[] | undefined;
  const slug = await getTeamSlugFromHeaders();
  const teamBasePath = `/t/${slug}`;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    sessionUserId = user?.id ?? null;
    team = await getCachedTeamSettingsHeader(slug);
    if (user) {
      const profile = await getProfile();
      const trow = await getTeamBySlug(supabase, slug);
      showManageNav =
        !!trow &&
        (profile?.role === "owner" || (await isStaffOfTeam(user.id, trow.id)));
      if (profile) {
        teamSwitcherOptions = await listTeamsForUser(user.id);
      }
    }
  } catch {
    team = { team_name: "S Ball", logo_path: null };
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full bg-navy-950 text-zinc-100 antialiased`}
    >
      <body className="flex min-h-full flex-col bg-navy-950 text-zinc-100">
        <ServiceWorkerRegister />
        <a
          href="#main-content"
          className="fixed left-4 top-4 z-[100] -translate-y-[220%] rounded-md bg-white px-4 py-2 text-sm font-medium text-navy-900 shadow-md transition-transform duration-150 focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-carolina focus:ring-offset-2 focus:ring-offset-navy-950"
        >
          Skip to main content
        </a>
        <Header
          team={team}
          teamBasePath={teamBasePath}
          sessionUserId={sessionUserId}
          showManageNav={showManageNav}
          teamSwitcherOptions={teamSwitcherOptions}
        />
        <main
          id="main-content"
          className="mx-auto w-full max-w-5xl flex-1 bg-navy-950 px-4 py-8 text-zinc-100"
          tabIndex={-1}
        >
          {children}
        </main>
        <footer className="border-t border-white/10 bg-black py-4 text-center text-xs text-zinc-500">
          S Ball team site
        </footer>
      </body>
    </html>
  );
}
