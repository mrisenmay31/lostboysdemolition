import { describe, expect, it } from "vitest";
import { buildEstimatesFilterHref, estimateStatusTone, parseStatusFilter } from "../listFilters";

// ============================================================
// Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
// (plan Task P1). Pure-helper tests for the estimates list page's status
// filter, tone map, and href builder — see listFilters.ts's header
// comment for why these live in their own zero-dependency module.
// ============================================================

describe("parseStatusFilter", () => {
  it.each([
    ["draft", "draft"],
    ["sent", "sent"],
    ["accepted", "accepted"],
    ["declined", "declined"],
  ])("accepts a chip-exposed status: %s -> %s", (raw, expected) => {
    expect(parseStatusFilter(raw)).toBe(expected);
  });

  it("accepts a legal enum value with no UI chip (superseded)", () => {
    expect(parseStatusFilter("superseded")).toBe("superseded");
  });

  it("accepts a legal enum value with no UI chip (historical)", () => {
    expect(parseStatusFilter("historical")).toBe("historical");
  });

  it("falls back to undefined ('All') for a garbage value", () => {
    expect(parseStatusFilter("bogus")).toBeUndefined();
  });

  it("falls back to undefined for an empty string", () => {
    expect(parseStatusFilter("")).toBeUndefined();
  });

  it("falls back to undefined when the param is absent", () => {
    expect(parseStatusFilter(undefined)).toBeUndefined();
  });

  it("is case-sensitive — 'Draft' is not the same as 'draft'", () => {
    expect(parseStatusFilter("Draft")).toBeUndefined();
  });
});

describe("estimateStatusTone", () => {
  it.each([
    ["draft", "neutral"],
    ["sent", "info"],
    ["accepted", "success"],
    ["declined", "danger"],
    ["superseded", "neutral"],
    ["historical", "neutral"],
  ] as const)("%s -> %s", (status, tone) => {
    expect(estimateStatusTone(status)).toBe(tone);
  });
});

describe("buildEstimatesFilterHref", () => {
  it("returns the bare path when every param is at its default", () => {
    expect(buildEstimatesFilterHref({})).toBe("/estimates");
  });

  it("omits a falsy q", () => {
    expect(buildEstimatesFilterHref({ q: "" })).toBe("/estimates");
  });

  it("includes q when set", () => {
    expect(buildEstimatesFilterHref({ q: "jorge" })).toBe("/estimates?q=jorge");
  });

  it("includes all=1 only when includeSuperseded is true", () => {
    expect(buildEstimatesFilterHref({ includeSuperseded: true })).toBe("/estimates?all=1");
    expect(buildEstimatesFilterHref({ includeSuperseded: false })).toBe("/estimates");
  });

  it("includes status only when set", () => {
    expect(buildEstimatesFilterHref({ status: "sent" })).toBe("/estimates?status=sent");
    expect(buildEstimatesFilterHref({ status: undefined })).toBe("/estimates");
  });

  it("composes all three params together, in a stable order", () => {
    expect(
      buildEstimatesFilterHref({ q: "jorge", includeSuperseded: true, status: "accepted" }),
    ).toBe("/estimates?q=jorge&all=1&status=accepted");
  });
});
