import { storagePublicUrl } from "@/lib/public-urls";

export type RosterPhotoConsent = "unset" | "opt_in" | "opt_out";

/** Non-staff: hide jersey photo when family opted out. Staff always see photos. */
export function rosterJerseyPhotoUrl(
  photoPath: string | null | undefined,
  consent: RosterPhotoConsent | null | undefined,
  isStaff: boolean,
): string | null {
  if (!photoPath?.trim()) return null;
  if (isStaff) return storagePublicUrl("player-photos", photoPath);
  const c = consent ?? "opt_in";
  if (c === "opt_out") return null;
  return storagePublicUrl("player-photos", photoPath);
}
