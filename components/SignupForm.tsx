"use client";

import { useId, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { messageForAuthClientFailure } from "@/lib/auth-client-errors";
import { submitGuardianInviteForSession } from "@/app/account/actions";
import { PENDING_INVITE_STORAGE_KEY, encodePendingGuardianInvite } from "@/lib/pending-invite-code";
import Link from "next/link";

export function SignupForm({ defaultTeamSlug = "" }: { defaultTeamSlug?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [awaitingEmailConfirm, setAwaitingEmailConfirm] = useState(false);
  const displayNameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const inviteId = useId();
  const errorId = useId();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setAwaitingEmailConfirm(false);
    try {
      const supabase = createClient();
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName },
          emailRedirectTo:
            typeof window !== "undefined"
              ? `${window.location.origin}/auth/callback?next=${encodeURIComponent("/account?step=link")}`
              : undefined,
        },
      });
      if (err) {
        setError(err.message);
        return;
      }

      const trimmedInvite = inviteCode.trim();
      const session = data.session;

      if (!session) {
        if (trimmedInvite) {
          try {
            localStorage.setItem(
              PENDING_INVITE_STORAGE_KEY,
              encodePendingGuardianInvite(trimmedInvite, defaultTeamSlug || undefined)
            );
          } catch {
            /* ignore quota / private mode */
          }
        }
        setAwaitingEmailConfirm(true);
        return;
      }

      if (trimmedInvite) {
        const linkResult = await submitGuardianInviteForSession(trimmedInvite, defaultTeamSlug || null);
        if (!linkResult.ok) {
          if (linkResult.error === "unauthorized") {
            setError("Could not link player. Try again from your account page.");
            return;
          }
          const params = new URLSearchParams({ step: "link", linkerr: String(linkResult.error) });
          window.location.assign(`/account?${params.toString()}`);
          return;
        }
      }

      window.location.assign("/account?step=link");
    } catch (caught) {
      const friendly = messageForAuthClientFailure(caught);
      setError(friendly ?? (caught instanceof Error ? caught.message : "Something went wrong"));
    } finally {
      setLoading(false);
    }
  }

  const invalid = !!error;

  if (awaitingEmailConfirm) {
    return (
      <div
        className="mx-auto max-w-sm space-y-4 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
        role="status"
      >
        <p className="text-sm font-medium text-zinc-800">Check your email</p>
        <p className="text-sm text-zinc-700">
          We sent a confirmation link to <span className="font-medium">{email}</span>. Open it to finish setting up
          your account, then sign in.
        </p>
        {inviteCode.trim() ? (
          <p className="text-sm text-zinc-700">
            After you confirm, we will use your invite code when you first sign in.
          </p>
        ) : null}
        <p className="text-sm">
          <Link href="/login" className="text-carolina underline">
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto max-w-sm space-y-4 rounded-xl surface-light border border-zinc-300 bg-white p-6 text-zinc-900 shadow-sm"
      aria-busy={loading}
      noValidate
    >
      <div>
        <label htmlFor={displayNameId} className="block text-sm font-medium text-zinc-700">
          Display name
        </label>
        <input
          id={displayNameId}
          type="text"
          name="displayName"
          autoComplete="name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="mt-1 w-full rounded border border-zinc-300 px-3 py-2"
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
        />
      </div>
      <div>
        <label htmlFor={emailId} className="block text-sm font-medium text-zinc-700">
          Email
        </label>
        <input
          id={emailId}
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded border border-zinc-300 px-3 py-2"
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
        />
      </div>
      <div>
        <label htmlFor={passwordId} className="block text-sm font-medium text-zinc-700">
          Password
        </label>
        <input
          id={passwordId}
          type="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded border border-zinc-300 px-3 py-2"
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
        />
      </div>
      <div>
        <label htmlFor={inviteId} className="block text-sm font-medium text-zinc-700">
          Invite code <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <input
          id={inviteId}
          type="text"
          name="inviteCode"
          autoComplete="off"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value)}
          className="mt-1 w-full rounded border border-zinc-300 px-3 py-2"
          placeholder="From your coach, to link to a player"
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
        />
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-50">
        {loading ? "Creating…" : "Create account"}
      </button>
      <p className="text-center text-sm text-zinc-600">
        Already have an account?{" "}
        <Link href="/login" className="text-carolina underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
