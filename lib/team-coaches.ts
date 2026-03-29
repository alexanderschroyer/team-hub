export type CoachRole = "head" | "assistant";

export type TeamCoach = {
  name: string;
  role: CoachRole;
  /** Plain email; omit or empty when not published */
  email?: string;
  /** Digits only (US), e.g. "2055617049" → tel:+12055617049 */
  phoneDigits?: string;
};

export const TEAM_COACHES: TeamCoach[] = [
  { name: "Courtney Perkins", role: "head" },
  {
    name: "Alexander Schroyer",
    role: "assistant",
    email: "alexsch12@gmail.com",
    phoneDigits: "2055617049",
  },
  { name: "Dillion Lowery", role: "assistant" },
];

export function coachRoleLabel(role: CoachRole): string {
  return role === "head" ? "Head coach" : "Assistant coach";
}

export function formatUsPhone(digits: string): string {
  const d = digits.replace(/\D/g, "");
  if (d.length === 10) {
    return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  }
  return digits;
}

export function telHref(phoneDigits: string): string {
  const d = phoneDigits.replace(/\D/g, "");
  if (!d) return "#";
  return d.length === 10 ? `tel:+1${d}` : `tel:+${d}`;
}
