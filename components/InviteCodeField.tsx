"use client";

import { useState } from "react";

export function InviteCodeField({ code, teamSlug }: { code: string | null; teamSlug?: string }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!code) {
    return <span className="text-xs text-zinc-500">—</span>;
  }

  async function copy() {
    const value = code;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setRevealed(true);
    }
  }

  async function copyParentLink() {
    const value = code;
    if (!value || !teamSlug?.trim()) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const u = new URL("/account", origin);
    u.searchParams.set("step", "link");
    u.searchParams.set("team", teamSlug.trim());
    u.searchParams.set("invite", value);
    try {
      await navigator.clipboard.writeText(u.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setRevealed(true);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <span className="font-mono text-xs tracking-tight text-zinc-800" aria-live="polite">
        {revealed ? code : "••••••••••"}
      </span>
      {!revealed ? (
        <button type="button" onClick={() => setRevealed(true)} className="text-xs font-medium text-carolina hover:underline">
          Show
        </button>
      ) : (
        <>
          <button type="button" onClick={() => void copy()} className="text-xs font-medium text-carolina hover:underline">
            {copied ? "Copied" : "Copy code"}
          </button>
          {teamSlug?.trim() ? (
            <button
              type="button"
              onClick={() => void copyParentLink()}
              className="text-xs font-medium text-carolina hover:underline"
            >
              Copy parent link
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
