import Link from "next/link";
import { ensureCalendarFeedToken, revokeCalendarFeedToken } from "@/app/account/actions";
import { getPublicSiteOrigin } from "@/lib/site-origin";
import { DEFAULT_TEAM_SLUG } from "@/lib/team-defaults";
import { AccountCalendarFeedCopy } from "@/components/AccountCalendarFeedCopy";

export async function AccountCalendarFeedSection({ calendarFeedToken }: { calendarFeedToken: string | null }) {
  const origin = await getPublicSiteOrigin();
  const path = calendarFeedToken ? `/calendar/${calendarFeedToken}` : null;
  const absoluteUrl = origin && path ? `${origin}${path}` : null;

  return (
    <section className="max-w-md space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm">
      <h2 className="font-semibold">Personal calendar link</h2>
      <p className="text-sm text-zinc-800">
        Create a private subscribe link you can add to Google Calendar or Apple Calendar. Revoke it anytime (old links
        stop working).
      </p>
      {calendarFeedToken && absoluteUrl ? (
        <div className="space-y-2">
          <p className="text-xs text-zinc-600">
            Same events as the public schedule; this URL is unique to your account so you can disable it without changing
            the team page.
          </p>
          <AccountCalendarFeedCopy absoluteUrl={absoluteUrl} icsPath={path!} />
          <form action={revokeCalendarFeedToken}>
            <button type="submit" className="text-sm text-red-700 underline">
              Revoke link
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-2">
          {!origin ? (
            <p className="text-xs text-amber-800">
              Set <code className="rounded bg-zinc-100 px-1">NEXT_PUBLIC_SITE_URL</code> for a stable copy/paste URL in
              production.
            </p>
          ) : null}
          <form action={ensureCalendarFeedToken}>
            <button type="submit" className="btn-primary min-h-10">
              Create personal calendar link
            </button>
          </form>
        </div>
      )}
      <p className="text-xs text-zinc-600">
        Anyone with the link can read the team schedule (same as{" "}
        <Link href={`/t/${DEFAULT_TEAM_SLUG}/schedule`} className="text-carolina underline">
          Schedule
        </Link>
        ). Do not share publicly if you treat the URL as private.
      </p>
    </section>
  );
}
