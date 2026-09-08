import { afterEach, describe, expect, it } from "vitest";
import { isOwnerAuthEnabled } from "../authMode";

// Estimate redesign, Session 18, 2026-09-08 (spec §2 "Identity"; plan
// task A1). The ruled default is OFF — only the literal string "true"
// re-arms owner auth (see authMode.ts's doc comment for why a loose
// truthy check would be wrong here).

const ORIGINAL = process.env.OWNER_AUTH_ENABLED;

afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.OWNER_AUTH_ENABLED;
  else process.env.OWNER_AUTH_ENABLED = ORIGINAL;
});

describe("isOwnerAuthEnabled", () => {
  it("is false when the env var is unset (the ruled default)", () => {
    delete process.env.OWNER_AUTH_ENABLED;
    expect(isOwnerAuthEnabled()).toBe(false);
  });

  it.each(["false", "TRUE", "1", "yes", ""])(
    "is false for any non-exact value, including %j",
    (v) => {
      process.env.OWNER_AUTH_ENABLED = v;
      expect(isOwnerAuthEnabled()).toBe(false);
    },
  );

  it('is true only for the exact literal string "true"', () => {
    process.env.OWNER_AUTH_ENABLED = "true";
    expect(isOwnerAuthEnabled()).toBe(true);
  });
});
