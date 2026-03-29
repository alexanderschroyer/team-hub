"use client";

import { useId, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { messageForAuthClientFailure } from "@/lib/auth-client-errors";

export function SignupForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const displayNameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const errorId = useId();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName },
          emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined,
        },
      });
      if (err) {
        setError(err.message);
        return;
      }
      window.location.assign("/account");
    } catch (caught) {
      const friendly = messageForAuthClientFailure(caught);
      setError(friendly ?? (caught instanceof Error ? caught.message : "Something went wrong"));
    } finally {
      setLoading(false);
    }
  }

  const invalid = !!error;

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
      {error ? (
        <p id={errorId} className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-50">
        {loading ? "Creating…" : "Create parent account"}
      </button>
    </form>
  );
}
