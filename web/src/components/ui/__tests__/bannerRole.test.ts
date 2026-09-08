import { describe, expect, it } from "vitest";
import { bannerRole } from "../Banner";

// ============================================================
// Lost Boys Demolition — web app — final fix wave, Session 20,
// 2026-09-08, final-review.md Minor #7. Pure helper test for Banner's
// tone -> ARIA role map. No jsdom — `bannerRole` takes and returns plain
// strings only.
// ============================================================

describe("bannerRole", () => {
  it("danger -> alert (an urgent interruption)", () => {
    expect(bannerRole("danger")).toBe("alert");
  });

  it("warning -> status (page-load informational, not urgent)", () => {
    expect(bannerRole("warning")).toBe("status");
  });

  it.each(["success", "info", "neutral", "accent"] as const)(
    "%s carries no role, unchanged",
    (tone) => {
      expect(bannerRole(tone)).toBeUndefined();
    },
  );
});
