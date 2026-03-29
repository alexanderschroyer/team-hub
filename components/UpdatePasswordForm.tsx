"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { messageForAuthClientFailure } from "@/lib/auth-client-errors";

export function UpdatePasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const pwId = useId();
  const confirmId = useId();
  const errorId = useId();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(err.message);
        return;
      }
      router.replace("/account?pwd=updated");
      router.refresh();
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
    >
      <div>
        <label htmlFor={pwId} className="block text-sm font-medium text-zinc-700">
          New password
        </label>
        <input
          id={pwId}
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
        <label htmlFor={confirmId} className="block text-sm font-medium text-zinc-700">
          Confirm password
        </label>
        <input
          id={confirmId}
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          required
          minLength={6}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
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
        {loading ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
