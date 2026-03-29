"use client";

import { useState } from "react";

const LIMIT = 220;

export function RosterBio({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  if (text.length <= LIMIT) {
    return <p className="mt-2 text-sm text-zinc-700">{text}</p>;
  }
  const shown = open ? text : text.slice(0, LIMIT).trimEnd() + "…";
  return (
    <div className="mt-2 text-sm text-zinc-700">
      <p>{shown}</p>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="btn-ghost mt-1"
      >
        {open ? "Show less" : "Read more"}
      </button>
    </div>
  );
}
