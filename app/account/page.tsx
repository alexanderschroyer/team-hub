import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import Link from "next/link";
import { friendlyAccountDbError } from "@/lib/account-db-errors";
import { PushNotificationsPanel } from "@/components/PushNotificationsPanel";
import { AccountGuardianLinkSection } from "@/components/AccountGuardianLinkSection";
import { AccountPendingInviteSync } from "@/components/AccountPendingInviteSync";
import { AccountCalendarFeedSection } from "@/components/AccountCalendarFeedSection";
import { AccountTeamDocumentsSection } from "@/components/AccountTeamDocumentsSection";
import { updateNotificationPrefs } from "./actions";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) {
    return (
      <p className="text-zinc-300">
        <Link href="/login" className="text-carolina underline">
          Log in
        </Link>{" "}
        to manage your account.
      </p>
    );
  }
  const supabase = await createClient();
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("notify_email, notify_sms, notify_push, phone_e164, notify_email_address, calendar_feed_token")
    .eq("id", user.id)
    .maybeSingle();

  const { data: links } = await supabase
    .from("player_guardians")
    .select("id, status, player_id")
    .eq("user_id", user.id);

  const pids = [...new Set((links ?? []).map((l) => l.player_id))];
  const { data: players } = pids.length
    ? await supabase.from("players").select("id, first_name, last_name").in("id", pids)
    : { data: [] as { id: string; first_name: string; last_name: string }[] };

  const focusLink = sp.step === "link";

  const msg =
    sp.prefs === "saved"
      ? "Preferences saved."
      : sp.pwd === "updated"
        ? "Your password was updated."
        : sp.link === "ok"
          ? "Guardian request submitted."
          : sp.cal === "on"
            ? "Personal calendar link created."
            : sp.cal === "off"
              ? "Personal calendar link revoked."
              : null;
  const err =
    typeof sp.err === "string"
      ? friendlyAccountDbError(sp.err)
      : typeof sp.linkerr === "string"
        ? sp.linkerr === "invalid"
          ? "Invalid invite code."
          : sp.linkerr === "missing"
            ? "Enter an invite code."
            : sp.linkerr === "duplicate"
              ? "You already requested this player."
              : sp.linkerr === "ambiguous"
                ? "That code matches more than one team. Open the link from your coach or enter the team slug below."
                : sp.linkerr
        : null;

  const guardianLinks = links ?? [];
  const guardianPlayers = players ?? [];
  const prefillInvite = typeof sp.invite === "string" ? sp.invite : "";
  const defaultTeamSlug = typeof sp.team === "string" ? sp.team : "";

  return (
    <div className="space-y-10">
      <AccountPendingInviteSync />
      <h1 className="text-2xl font-bold">{focusLink ? "Link to your athlete" : "Account"}</h1>
      {focusLink ? (
        <p className="max-w-md text-sm text-zinc-300">
          Start here with the invite code from your coach. You can set up schedule alerts and notifications afterward.
        </p>
      ) : null}
      {msg ? (
        <p className="text-sm text-emerald-700" role="status" aria-live="polite" tabIndex={-1}>
          {msg}
        </p>
      ) : null}
      {err ? (
        <p className="text-sm text-red-600" role="alert">
          {err}
        </p>
      ) : null}
      {profileError && !focusLink ? (
        <p className="text-sm text-red-600" role="alert">
          {friendlyAccountDbError(profileError.message)}
        </p>
      ) : null}

      {focusLink ? (
        <>
          <AccountGuardianLinkSection
            returnStepLink
            links={guardianLinks}
            players={guardianPlayers}
            prefillInvite={prefillInvite}
            defaultTeamSlug={defaultTeamSlug}
          />
          <p className="text-sm">
            <Link href="/account" className="text-carolina underline">
              Set up schedule alerts and notifications
            </Link>
          </p>
        </>
      ) : (
        <>
          <section className="max-w-md space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm">
            <h2 className="font-semibold">Schedule alerts</h2>
            <p className="text-sm text-zinc-800">
              Staff choose whether to notify the team when they save schedule changes. Turn channels on here.
            </p>
            <form action={updateNotificationPrefs} className="space-y-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="notify_email" defaultChecked={profile?.notify_email ?? true} />
                Email alerts
              </label>
              <fieldset className="space-y-2 border-0 p-0">
                <legend className="text-sm font-medium text-zinc-700">Send email alerts to</legend>
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="notify_email_target"
                    value="account"
                    className="mt-0.5"
                    defaultChecked={!profile?.notify_email_address}
                  />
                  <span>
                    Sign-in email
                    {user.email ? (
                      <span className="block text-xs font-normal text-zinc-600">{user.email}</span>
                    ) : (
                      <span className="block text-xs font-normal text-zinc-600">(none on file)</span>
                    )}
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="notify_email_target"
                    value="other"
                    className="mt-0.5"
                    defaultChecked={!!profile?.notify_email_address}
                  />
                  <span className="min-w-0 flex-1">
                    Different email
                    <input
                      type="email"
                      name="notify_email_address"
                      autoComplete="email"
                      defaultValue={profile?.notify_email_address ?? ""}
                      className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                      placeholder="you@example.com"
                    />
                  </span>
                </label>
              </fieldset>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="notify_sms" defaultChecked={profile?.notify_sms ?? false} />
                SMS alerts (opt-in)
              </label>
              <p className="text-xs text-zinc-700">
                By enabling SMS, you agree to receive automated team schedule messages at the number you provide. Message
                frequency varies. Reply STOP to opt out (when supported by our provider). Message and data rates may
                apply.
              </p>
              <div>
                <label className="text-sm font-medium text-zinc-700">Mobile (E.164, e.g. +15551234567)</label>
                <input
                  name="phone_e164"
                  defaultValue={profile?.phone_e164 ?? ""}
                  className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm"
                  placeholder="+1..."
                />
              </div>
              <button type="submit" className="btn-primary min-h-10">
                Save preferences
              </button>
            </form>
          </section>

          <AccountCalendarFeedSection calendarFeedToken={profile?.calendar_feed_token ?? null} />

          <AccountTeamDocumentsSection />

          <section className="max-w-md space-y-3 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm">
            <h2 className="font-semibold">Team hub (browser push)</h2>
            <PushNotificationsPanel
              vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""}
              initialNotifyPush={profile?.notify_push ?? false}
            />
          </section>

          <AccountGuardianLinkSection
            returnStepLink={false}
            links={guardianLinks}
            players={guardianPlayers}
            prefillInvite=""
            defaultTeamSlug=""
          />
        </>
      )}
    </div>
  );
}
