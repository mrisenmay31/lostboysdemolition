import { describe, expect, it } from "vitest";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import type { LineItemDraft } from "@/lib/estimates/types";
import {
  addCustomScopeLine,
  filterLibraryByQuery,
  filterScopeItemsByJobType,
  queryHasCurrency,
  queryMatchesExistingNameExactly,
  reconcileScopeLines,
  removeScopeLineAt,
} from "../_lib/scopeFilter";

function item(overrides: Partial<ScopeLibraryItem> & { id: string; name: string }): ScopeLibraryItem {
  return {
    defaultDescription: "",
    defaultLaborHours: 0,
    defaultDumpCount: 0,
    defaultMaterialsCost: null,
    jobTypeApplicability: ["Residential", "Commercial"],
    ...overrides,
  };
}

const ITEMS: ScopeLibraryItem[] = [
  item({ id: "1", name: "Shed Removal", jobTypeApplicability: ["Residential"] }),
  item({ id: "2", name: "Concrete Demo", jobTypeApplicability: ["Residential", "Commercial"] }),
  item({ id: "3", name: "Office Cleanout", jobTypeApplicability: ["Commercial"] }),
];

describe("filterScopeItemsByJobType", () => {
  it("returns everything when no job type is picked", () => {
    expect(filterScopeItemsByJobType(ITEMS, null)).toHaveLength(3);
  });
  it("filters to applicable items for Residential", () => {
    const result = filterScopeItemsByJobType(ITEMS, "Residential");
    expect(result.map((i) => i.id)).toEqual(["1", "2"]);
  });
  it("filters to applicable items for Commercial", () => {
    const result = filterScopeItemsByJobType(ITEMS, "Commercial");
    expect(result.map((i) => i.id)).toEqual(["2", "3"]);
  });
});

describe("filterLibraryByQuery", () => {
  it("returns everything for a blank query", () => {
    expect(filterLibraryByQuery(ITEMS, "  ")).toHaveLength(3);
  });
  it("matches case-insensitively by substring", () => {
    expect(filterLibraryByQuery(ITEMS, "demo").map((i) => i.id)).toEqual(["2"]);
  });
});

describe("queryMatchesExistingNameExactly", () => {
  it("is true for a blank query (never offer add-custom)", () => {
    expect(queryMatchesExistingNameExactly(ITEMS, "")).toBe(true);
  });
  it("is true for an exact (case-insensitive) match", () => {
    expect(queryMatchesExistingNameExactly(ITEMS, "concrete demo")).toBe(true);
  });
  it("is false for a non-matching query", () => {
    expect(queryMatchesExistingNameExactly(ITEMS, "tree removal")).toBe(false);
  });
});

describe("reconcileScopeLines", () => {
  it("adds a new library line when its id is newly picked", () => {
    const result = reconcileScopeLines([], ITEMS, ["1"]);
    expect(result).toEqual([
      { scopeLibraryId: "1", name: "Shed Removal", description: "", customerPrice: 0, isCustom: false },
    ]);
  });

  it("removes a library line when its id is no longer picked", () => {
    const current: LineItemDraft[] = [
      { scopeLibraryId: "1", name: "Shed Removal", customerPrice: 10, isCustom: false },
      { scopeLibraryId: "2", name: "Concrete Demo", customerPrice: 20, isCustom: false },
    ];
    const result = reconcileScopeLines(current, ITEMS, ["2"]);
    expect(result).toHaveLength(1);
    expect(result[0].scopeLibraryId).toBe("2");
  });

  it("never touches custom lines", () => {
    const current: LineItemDraft[] = [
      { scopeLibraryId: null, name: "Tree removal", customerPrice: 5, isCustom: true },
    ];
    const result = reconcileScopeLines(current, ITEMS, ["1"]);
    expect(result.some((l) => l.isCustom && l.name === "Tree removal")).toBe(true);
    expect(result.some((l) => l.scopeLibraryId === "1")).toBe(true);
  });

  it("does not mutate its input array", () => {
    const current: LineItemDraft[] = [];
    reconcileScopeLines(current, ITEMS, ["1"]);
    expect(current).toEqual([]);
  });
});

describe("addCustomScopeLine", () => {
  it("appends a trimmed custom line", () => {
    const result = addCustomScopeLine([], "  Tree and stump haul-off  ");
    expect(result).toEqual([
      { scopeLibraryId: null, name: "Tree and stump haul-off", customerPrice: 0, isCustom: true },
    ]);
  });
  it("is a no-op for a blank query", () => {
    expect(addCustomScopeLine([], "   ")).toEqual([]);
  });
});

describe("removeScopeLineAt", () => {
  it("removes only the line at the given index", () => {
    const lines: LineItemDraft[] = [
      { name: "A", customerPrice: 0, isCustom: false },
      { name: "B", customerPrice: 0, isCustom: false },
    ];
    expect(removeScopeLineAt(lines, 0)).toEqual([lines[1]]);
  });
});

// ============================================================
// queryHasCurrency — final fix wave, Session 20, 2026-09-08,
// final-review.md Minor #4. Same pattern as validate.ts's
// CURRENCY_IN_TEXT_PATTERN — this is a thin re-export-and-test, proving
// ScopePicker's early-warning check fires on exactly the strings
// validate.ts's schema would later reject.
// ============================================================

describe("queryHasCurrency", () => {
  it.each(["$500", "$ 500", "500 usd", "12.50 dollars", "Fence removal $200"])(
    "flags %s as containing a currency amount",
    (text) => {
      expect(queryHasCurrency(text)).toBe(true);
    },
  );

  it.each(["Shed removal", "Concrete demo", "", "  "])(
    "does not flag %s",
    (text) => {
      expect(queryHasCurrency(text)).toBe(false);
    },
  );
});
