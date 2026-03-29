"use client";

import { useState } from "react";

export function InviteCodeField({ code }: { code: string | null }) {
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
        <button type="button" onClick={() => void copy()} className="text-xs font-medium text-carolina hover:underline">
          {copied ? "Copied" : "Copy"}
        </button>
      )}
    </div>
  );
}
