/** Human-readable labels for gallery moderation (DB still uses approved | pending | hidden). */

export function galleryModerationLabel(status: string, isStaff: boolean): string {
  switch (status) {
    case "approved":
      return "Published";
    case "pending":
      return "Pending review";
    case "hidden":
      return isStaff ? "Hidden from team" : status;
    default:
      return status;
  }
}
