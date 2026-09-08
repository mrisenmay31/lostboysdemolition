import { describe, expect, it } from "vitest";
import { activeNavHref, type BottomNavItem } from "../BottomNav";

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
