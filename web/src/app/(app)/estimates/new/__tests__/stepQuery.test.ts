import { describe, expect, it } from "vitest";
import { buildStepQuery, parseStepParam } from "../_lib/stepQuery";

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
