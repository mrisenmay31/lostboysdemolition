import { describe, expect, it } from "vitest";
import { decideProxyAction, safeNextPath } from "../proxyDecision";

// Estimate redesign, Session 18, 2026-09-08 (plan task A1): owner auth
// dormancy added an `authEnabled` parameter. Every pre-existing case
// below is preserved verbatim and duplicated under `authEnabled=true`
// (byte-for-byte the old behavior); the new `authEnabled=false` cases
// prove the dormant mode always passes through, with no session read
// implied by "no user" — even on routes that used to gate.
describe("decideProxyAction — authEnabled=true (existing behavior, unchanged)", () => {
  it("redirects unauthenticated /jobs and /jobs/* to sign-in with next", () => {
    expect(decideProxyAction("/jobs", false, true)).toEqual({ kind: "redirect_sign_in", next: "/jobs" });
    expect(decideProxyAction("/jobs/JOB-1108/costs", false, true)).toEqual({
      kind: "redirect_sign_in",
      next: "/jobs/JOB-1108/costs",
    });
  });
  it("passes authenticated /jobs through", () => {
    expect(decideProxyAction("/jobs", true, true)).toEqual({ kind: "next" });
  });
  it("passes / and /estimates and /auth through regardless of session", () => {
    expect(decideProxyAction("/", false, true)).toEqual({ kind: "next" });
    expect(decideProxyAction("/estimates", false, true)).toEqual({ kind: "next" });
    expect(decideProxyAction("/auth/sign-in", false, true)).toEqual({ kind: "next" });
  });
  it("does not treat /jobsish prefixes as gated", () => {
    expect(decideProxyAction("/jobsite", false, true)).toEqual({ kind: "next" });
  });
});

describe("decideProxyAction — authEnabled=false (dormant, ruled default)", () => {
  it("passes /jobs and /jobs/* through with no user", () => {
    expect(decideProxyAction("/jobs", false, false)).toEqual({ kind: "next" });
    expect(decideProxyAction("/jobs/JOB-1/costs", false, false)).toEqual({ kind: "next" });
  });
  it("passes / and /estimates and /auth through too", () => {
    expect(decideProxyAction("/", false, false)).toEqual({ kind: "next" });
    expect(decideProxyAction("/estimates", false, false)).toEqual({ kind: "next" });
    expect(decideProxyAction("/auth/sign-in", false, false)).toEqual({ kind: "next" });
  });
  it("is unaffected by hasUser=true — always next", () => {
    expect(decideProxyAction("/jobs", true, false)).toEqual({ kind: "next" });
  });
});

describe("safeNextPath", () => {
  it("accepts a same-origin path", () => {
    expect(safeNextPath("/jobs/JOB-1108")).toBe("/jobs/JOB-1108");
  });
  it.each([null, "", "https://evil.example", "//evil.example", "jobs", "/\\evil"])(
    "falls back to / for %s",
    (v) => {
      expect(safeNextPath(v)).toBe("/");
    },
  );
});
