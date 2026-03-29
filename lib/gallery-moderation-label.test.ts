import { describe, expect, it } from "vitest";
import { galleryModerationLabel } from "./gallery-moderation-label";

describe("galleryModerationLabel", () => {
  it("maps known statuses for participants", () => {
    expect(galleryModerationLabel("approved", false)).toBe("Published");
    expect(galleryModerationLabel("pending", false)).toBe("Pending review");
  });

  it("expands hidden for staff", () => {
    expect(galleryModerationLabel("hidden", true)).toBe("Hidden from team");
  });
});
