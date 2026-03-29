/** Loose but practical check for notification destination addresses. */
export function isValidNotificationEmail(value: string): boolean {
  const s = value.trim();
  if (s.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}
