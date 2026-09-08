import { describe, expect, it } from "vitest";
import { resolveChipClick, type ChipOption } from "../ChipGroup";

// ============================================================
// Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
// (plan Task D2, fix round 1). Pure helper test for ChipGroup's click
// resolution logic — no jsdom, the component itself is not mounted.
// ============================================================

const opt = (value: string, dashed = false): ChipOption<string> => ({
  value,
  label: value,
  dashed,
});

describe("resolveChipClick — dashed (action) options", () => {
  it("always resolves to the bare value in single mode, regardless of selection", () => {
    expect(resolveChipClick(opt("custom", true), [], false)).toBe("custom");
  });
  it("always resolves to the bare value in multi mode, never toggled into the array", () => {
    expect(resolveChipClick(opt("custom", true), [], true)).toBe("custom");
  });
  it("still resolves to the bare value even if that value happens to already be selected", () => {
    // A dashed option is an action chip, not a selection — being
    // "already selected" is not a concept that applies to it.
    expect(resolveChipClick(opt("custom", true), ["custom", "other"], true)).toBe("custom");
  });
});

describe("resolveChipClick — single-select mode", () => {
  it("resolves to the clicked option's value no matter what was selected before", () => {
    expect(resolveChipClick(opt("b"), ["a"], false)).toBe("b");
  });
  it("resolves to the clicked value even if it was already the selection", () => {
    expect(resolveChipClick(opt("a"), ["a"], false)).toBe("a");
  });
});

describe("resolveChipClick — multi-select mode", () => {
  it("adds the value when not currently selected", () => {
    expect(resolveChipClick(opt("b"), ["a"], true)).toEqual(["a", "b"]);
  });
  it("removes the value when currently selected", () => {
    expect(resolveChipClick(opt("a"), ["a", "b"], true)).toEqual(["b"]);
  });
  it("returns an empty array when removing the only selected value", () => {
    expect(resolveChipClick(opt("a"), ["a"], true)).toEqual([]);
  });
  it("does not mutate the input array", () => {
    const selected = ["a"];
    resolveChipClick(opt("b"), selected, true);
    expect(selected).toEqual(["a"]);
  });
});
