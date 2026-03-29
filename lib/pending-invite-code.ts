/** Client-only: stash invite code when email confirmation is required before session exists. */
export const PENDING_INVITE_STORAGE_KEY = "sball_pending_invite_code";

const PENDING_SEP = "|";

/** Encode optional team slug for multi-team invite disambiguation (code is hex-only). */
export function encodePendingGuardianInvite(code: string, teamSlug?: string | null): string {
  const c = code.trim();
  const t = teamSlug?.trim() ?? "";
  return t ? `${c}${PENDING_SEP}${t}` : c;
}

export function decodePendingGuardianInvite(raw: string): { code: string; teamSlug?: string } {
  const s = raw.trim();
  const i = s.indexOf(PENDING_SEP);
  if (i === -1) return { code: s };
  return {
    code: s.slice(0, i).trim(),
    teamSlug: s.slice(i + PENDING_SEP.length).trim() || undefined,
  };
}
