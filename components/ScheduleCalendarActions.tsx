"use client";

import { useState } from "react";

const ICS_PATH = "/schedule/calendar.ics";

type Props = {
  absoluteIcsUrl: string | null;
};

export function ScheduleCalendarActions({ absoluteIcsUrl }: Props) {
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
    <div className="flex max-w-md flex-col items-stretch gap-2 sm:items-end">
      <a href={ICS_PATH} className="btn-outline-carolina-dark self-end text-center sm:self-end">
        Download schedule (.ics)
      </a>
      <p className="text-right text-xs leading-snug text-zinc-400">
        Standard iCalendar (.ics)—works with Google Calendar, Outlook, Apple Calendar, and most phone
        calendar apps.
      </p>
      {absoluteIcsUrl ? (
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={subLinkClass} onClick={copyLink}>
              {copied ? "Copied link" : "Copy calendar URL"}
            </button>
            {googleHref ? (
              <a
                href={googleHref}
                target="_blank"
                rel="noopener noreferrer"
                className={subLinkClass}
              >
                Open in Google Calendar
              </a>
            ) : null}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {outlookPersonalHref ? (
              <a
                href={outlookPersonalHref}
                target="_blank"
                rel="noopener noreferrer"
                className={subLinkClass}
              >
                Outlook (personal)
              </a>
            ) : null}
            {outlookWorkHref ? (
              <a
                href={outlookWorkHref}
                target="_blank"
                rel="noopener noreferrer"
                className={subLinkClass}
              >
                Outlook (work/school)
              </a>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="text-right text-xs text-zinc-500">
          To subscribe by URL, use this site&apos;s address plus <code className="text-zinc-400">{ICS_PATH}</code>{" "}
          (or set <code className="text-zinc-400">NEXT_PUBLIC_SITE_URL</code> for a stable link).
        </p>
      )}
    </div>
  );
}
