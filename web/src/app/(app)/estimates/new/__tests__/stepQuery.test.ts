import { describe, expect, it } from "vitest";
import { buildStepQuery, clampStep, parseStepParam, resolveInitialStep } from "../_lib/stepQuery";

describe("parseStepParam", () => {
  it("parses valid steps", () => {
    expect(parseStepParam("1")).toBe(1);
    expect(parseStepParam("2")).toBe(2);
    expect(parseStepParam("3")).toBe(3);
    expect(parseStepParam("4")).toBe(4);
  });
  it("returns null for null/undefined", () => {
    expect(parseStepParam(null)).toBeNull();
    expect(parseStepParam(undefined)).toBeNull();
  });
  it("returns null for out-of-range or unparseable values", () => {
    expect(parseStepParam("0")).toBeNull();
    expect(parseStepParam("5")).toBeNull();
    expect(parseStepParam("abc")).toBeNull();
    expect(parseStepParam("")).toBeNull();
  });
});

describe("buildStepQuery", () => {
  it("omits draft entirely when null", () => {
    expect(buildStepQuery(1, null)).toBe("?step=1");
  });
  it("includes draft once one exists", () => {
    expect(buildStepQuery(3, "abc-123")).toBe("?step=3&draft=abc-123");
  });
});

// W fix 0 (controller ruling, 2026-09-08 — spec §3 Drafts: "opening one
// resumes at the saved step on any device"): exact cases the ruling named.
describe("resolveInitialStep", () => {
  it("no param + saved 3 -> 3", () => {
    expect(resolveInitialStep(null, 3)).toBe(3);
  });
  it("param 2 + saved 3 -> 2 (a valid URL step always wins)", () => {
    expect(resolveInitialStep("2", 3)).toBe(2);
  });
  it("garbage param + saved 4 -> 4", () => {
    expect(resolveInitialStep("abc", 4)).toBe(4);
  });
  it("nothing -> 1", () => {
    expect(resolveInitialStep(null, undefined)).toBe(1);
    expect(resolveInitialStep(undefined, undefined)).toBe(1);
  });
});

describe("clampStep", () => {
  it("passes through valid steps unchanged", () => {
    expect(clampStep(1)).toBe(1);
    expect(clampStep(4)).toBe(4);
  });
  it("clamps out-of-range values to the nearest bound", () => {
    expect(clampStep(0)).toBe(1);
    expect(clampStep(-5)).toBe(1);
    expect(clampStep(5)).toBe(4);
    expect(clampStep(99)).toBe(4);
  });
  it("rounds a fractional value before clamping", () => {
    expect(clampStep(2.6)).toBe(3);
  });
  it("falls back to 1 for a non-finite value", () => {
    expect(clampStep(NaN)).toBe(1);
    expect(clampStep(Infinity)).toBe(1);
  });
});
