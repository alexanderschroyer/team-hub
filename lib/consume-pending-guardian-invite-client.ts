"use client";

import { submitGuardianInviteForSession } from "@/app/account/actions";
import { PENDING_INVITE_STORAGE_KEY, decodePendingGuardianInvite } from "@/lib/pending-invite-code";

/** Returns a path to navigate to if a pending code was consumed, or null if there was none. */
export async function tryConsumePendingGuardianInviteFromStorage(): Promise<string | null> {
  let pending: string | null = null;
  try {
    pending = localStorage.getItem(PENDING_INVITE_STORAGE_KEY);
  } catch {
    return null;
  }
  const trimmed = pending?.trim() ?? "";
  if (!trimmed) return null;
  try {
    localStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  const { code, teamSlug } = decodePendingGuardianInvite(trimmed);
  if (!code) return null;
  const linkResult = await submitGuardianInviteForSession(code, teamSlug);
  if (linkResult.ok) return "/account?step=link&link=ok";
  if (linkResult.error === "unauthorized") return "/account";
  const params = new URLSearchParams({ step: "link", linkerr: String(linkResult.error) });
  return `/account?${params.toString()}`;
}
