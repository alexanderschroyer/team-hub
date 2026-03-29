import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DEFAULT_TEAM_SLUG } from "@/lib/team-defaults";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    redirect(`/t/${DEFAULT_TEAM_SLUG}/dashboard`);
  }
  const tb = `/t/${DEFAULT_TEAM_SLUG}`;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Welcome</h1>
      <p className="max-w-xl text-zinc-300">
        Roster, schedule, Team hub, and stats for families and coaches. Sign up to link to a player with your
        coach&apos;s invite code and get schedule alerts when staff choose to notify the team.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href={`${tb}/roster`} className="btn-primary btn-on-dark">
          View roster
        </Link>
        <Link href={`${tb}/schedule`} className="btn-outline-dark">
          Schedule
        </Link>
        <Link href="/signup" className="btn-outline-dark">
          Sign up
        </Link>
        <Link href="/login" className="btn-outline-dark">
          Log in
        </Link>
        <Link href="/contact" className="btn-outline-dark">
          Contact
        </Link>
      </div>
    </div>
  );
}
