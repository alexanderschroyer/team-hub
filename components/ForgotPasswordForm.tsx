"use client";

import { useId, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { messageForAuthClientFailure } from "@/lib/auth-client-errors";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const emailId = useId();
  const errorId = useId();
  const successId = useId();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMsg(null);
    try {
      const supabase = createClient();
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: origin ? `${origin}/auth/callback?next=/update-password` : undefined,
      });
      if (err) {
        setError(err.message);
        return;
      }
      setMsg("If an account exists for that email, you will receive a reset link shortly.");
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
      className="mx-auto max-w-sm space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 text-zinc-900"
      aria-busy={loading}
    >
      <h2 className="text-sm font-semibold text-zinc-800">Forgot password</h2>
      <p className="text-xs text-zinc-600">We will email you a link to choose a new password.</p>
      <div>
        <label htmlFor={emailId} className="block text-xs font-medium text-zinc-700">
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
          className="mt-1 w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
          aria-invalid={invalid}
          aria-describedby={[invalid ? errorId : "", msg ? successId : ""].filter(Boolean).join(" ") || undefined}
        />
      </div>
      {error ? (
        <p id={errorId} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      {msg ? (
        <p id={successId} className="text-xs text-emerald-800" role="status">
          {msg}
        </p>
      ) : null}
      <button type="submit" disabled={loading} className="btn-primary w-full text-sm disabled:opacity-50">
        {loading ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}
