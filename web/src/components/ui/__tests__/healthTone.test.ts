import { describe, expect, it } from "vitest";
import { healthTone } from "../Banner";

// ============================================================
// Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
// (plan Task D2). Pure helper test for the shared health-status -> PillTone
// map. No jsdom — `healthTone` takes and returns plain strings only.
// ============================================================

describe("healthTone", () => {
  it.each([
    ["on_track", "success"],
    ["healthy", "success"],
    ["at_risk", "warning"],
    ["watch", "warning"],
    ["over_budget", "danger"],
    ["critical", "danger"],
    ["unknown", "neutral"],
    ["pending", "neutral"],
  ] as const)("maps %s -> %s", (health, tone) => {
    expect(healthTone(health)).toBe(tone);
  });

  it("falls back to neutral for any unrecognized status", () => {
    expect(healthTone("some_future_status")).toBe("neutral");
    expect(healthTone("")).toBe("neutral");
  });
});
