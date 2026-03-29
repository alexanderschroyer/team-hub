"use client";

import { useState } from "react";

type Props = {
  absoluteIcsUrl: string | null;
  /** Path under this site (e.g. /t/my-team/schedule/calendar.ics). Defaults to legacy /schedule/calendar.ics. */
  icsPath?: string;
};

export function ScheduleCalendarActions({ absoluteIcsUrl, icsPath = "/schedule/calendar.ics" }: Props) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    if (!absoluteIcsUrl) return;
    await navigator.clipboard.writeText(absoluteIcsUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const googleHref = absoluteIcsUrl
    ? `https://www.google.com/calendar/render?cid=${encodeURIComponent(absoluteIcsUrl)}`
    : null;

  const outlookPersonalHref = absoluteIcsUrl
    ? `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(absoluteIcsUrl)}`
    : null;

  const outlookWorkHref = absoluteIcsUrl
    ? `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(absoluteIcsUrl)}`
    : null;

  const subLinkClass =
    "btn-outline-dark inline-flex min-h-[2.25rem] cursor-pointer items-center justify-center px-3 py-1.5 text-xs sm:text-sm";

  return (
    <div className="w-full rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex flex-col gap-3">
        <a
          href={icsPath}
          className="btn-outline-carolina-dark w-full text-center sm:w-auto sm:self-start lg:self-end"
        >
          Download schedule (.ics)
        </a>
        <p className="text-left text-xs leading-snug text-zinc-400 lg:text-right">
          iCalendar (.ics) works with Google, Outlook, Apple, and most phone calendars.
        </p>
        {absoluteIcsUrl ? (
          <div className="flex flex-wrap gap-2 justify-start lg:justify-end">
            <button type="button" className={subLinkClass} onClick={copyLink}>
              {copied ? "Copied link" : "Copy calendar URL"}
            </button>
            {googleHref ? (
              <a href={googleHref} target="_blank" rel="noopener noreferrer" className={subLinkClass}>
                Open in Google Calendar
              </a>
            ) : null}
            {outlookPersonalHref ? (
              <a href={outlookPersonalHref} target="_blank" rel="noopener noreferrer" className={subLinkClass}>
                Outlook (personal)
              </a>
            ) : null}
            {outlookWorkHref ? (
              <a href={outlookWorkHref} target="_blank" rel="noopener noreferrer" className={subLinkClass}>
                Outlook (work/school)
              </a>
            ) : null}
          </div>
        ) : (
          <p className="text-left text-xs text-zinc-500 lg:text-right">
            To subscribe by URL, use this site&apos;s address plus <code className="text-zinc-400">{icsPath}</code>{" "}
            (or set <code className="text-zinc-400">NEXT_PUBLIC_SITE_URL</code> for a stable link).
          </p>
        )}
      </div>
    </div>
  );
}
