type Ev = {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  location: string;
  notes: string | null;
};

function icsEscape(s: string) {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function toUtc(dt: string) {
  const d = new Date(dt);
  return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export function buildTeamCalendarIcs(events: Ev[], calName: string) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//S Ball//Team Schedule//EN",
    `X-WR-CALNAME:${icsEscape(calName)}`,
  ];
  for (const ev of events) {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${ev.id}@sball-site`);
    lines.push(`DTSTAMP:${toUtc(new Date().toISOString())}`);
    lines.push(`DTSTART:${toUtc(ev.start_at)}`);
    lines.push(`DTEND:${toUtc(ev.end_at)}`);
    lines.push(`SUMMARY:${icsEscape(ev.title)}`);
    if (ev.location) lines.push(`LOCATION:${icsEscape(ev.location)}`);
    if (ev.notes) lines.push(`DESCRIPTION:${icsEscape(ev.notes)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
