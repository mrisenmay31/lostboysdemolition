import { describe, expect, it } from "vitest";
import { activeNavHref, shouldHideBottomNav, type BottomNavItem } from "../BottomNav";

// ============================================================
// Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
// (plan Task D2, fix round 1). Pure helper test for BottomNav's
// longest-prefix-match active-tab resolution — no jsdom, `usePathname` is
// not exercised.
// ============================================================

const ITEMS: BottomNavItem[] = [
  { href: "/jobs", label: "Jobs" },
  { href: "/estimates", label: "Estimates" },
  { href: "/estimates/new", label: "New" },
];

describe("activeNavHref", () => {
  it.each([
    ["/jobs", "/jobs"],
    ["/estimates", "/estimates"],
    ["/estimates/new", "/estimates/new"],
  ])("exact match: %s -> %s", (pathname, expected) => {
    expect(activeNavHref(pathname, ITEMS)).toBe(expected);
  });

  it("a route nested under a tab highlights that tab (/jobs/JOB-1/costs -> /jobs)", () => {
    expect(activeNavHref("/jobs/JOB-1/costs", ITEMS)).toBe("/jobs");
  });

  it("picks the longest matching prefix so /estimates/new doesn't also light up /estimates", () => {
    expect(activeNavHref("/estimates/new", ITEMS)).toBe("/estimates/new");
    expect(activeNavHref("/estimates/new/draft", ITEMS)).toBe("/estimates/new");
  });

  it("a route under /estimates that is not under /estimates/new highlights /estimates", () => {
    expect(activeNavHref("/estimates/1234", ITEMS)).toBe("/estimates");
  });

  it("returns null for an unrelated path", () => {
    expect(activeNavHref("/auth/sign-in", ITEMS)).toBeNull();
  });

  it("returns null for a null pathname", () => {
    expect(activeNavHref(null, ITEMS)).toBeNull();
  });
});

// ============================================================
// shouldHideBottomNav — final fix wave, Session 20, 2026-09-08,
// final-review.md Minor #5. The wizard's own fixed footer overlaps this
// in-flow nav at full scroll on the three wizard-entry routes.
// ============================================================

describe("shouldHideBottomNav", () => {
  it.each([
    "/estimates/new",
    "/estimates/new?step=2",
    "/estimates/drafts/aaaa-bbbb",
    "/estimates/aaaa-bbbb/revise",
    "/estimates/1234/revise",
  ])("hides on wizard route %s", (pathname) => {
    // query strings never reach usePathname() in Next — this covers the
    // (unreachable in practice) case defensively.
    const path = pathname.split("?")[0];
    expect(shouldHideBottomNav(path)).toBe(true);
  });

  it.each([
    "/estimates",
    "/estimates/aaaa-bbbb",
    "/jobs",
    "/jobs/JOB-1/costs",
    "/auth/sign-in",
  ])("does not hide on a non-wizard route %s", (pathname) => {
    expect(shouldHideBottomNav(pathname)).toBe(false);
  });

  it("does not falsely match a route that merely CONTAINS 'revise' as a longer segment", () => {
    expect(shouldHideBottomNav("/estimates/aaaa-bbbb/revise/confirm")).toBe(false);
  });

  it("returns false for a null pathname", () => {
    expect(shouldHideBottomNav(null)).toBe(false);
  });
});
