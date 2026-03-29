"use client";

import { useState } from "react";

export function AccountCalendarFeedCopy({ absoluteUrl, icsPath }: { absoluteUrl: string; icsPath: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(absoluteUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const sub =
    "btn-outline-dark inline-flex min-h-[2.25rem] cursor-pointer items-center justify-center px-3 py-1.5 text-xs sm:text-sm";

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <a href={icsPath} className="btn-outline-carolina w-full text-center sm:w-auto">
        Download .ics
      </a>
      <button type="button" className={`${sub} w-full sm:w-auto`} onClick={copy}>
        {copied ? "Copied" : "Copy subscribe URL"}
      </button>
      {absoluteUrl ? (
        <a
          href={`https://www.google.com/calendar/render?cid=${encodeURIComponent(absoluteUrl)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${sub} w-full sm:w-auto text-center`}
        >
          Google Calendar
        </a>
      ) : null}
    </div>
  );
}
