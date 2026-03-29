import type { EventRow } from "./types";

export function buildEventAlertLines(event: EventRow): string[] {
  return [
    `Schedule update: ${event.title}`,
    `When: ${new Date(event.start_at).toLocaleString()} – ${new Date(event.end_at).toLocaleString()}`,
    event.location ? `Where: ${event.location}` : "",
    event.opponent ? `Opponent: ${event.opponent}` : "",
  ].filter(Boolean);
}

export function buildEventSmsBody(event: EventRow): string {
  return buildEventAlertLines(event).join(" | ");
}
