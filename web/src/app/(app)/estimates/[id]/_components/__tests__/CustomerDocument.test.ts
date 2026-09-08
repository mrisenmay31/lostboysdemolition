import { describe, expect, it } from "vitest";
import { resolveDocumentLines } from "../CustomerDocument";
import type { EstimateLineItemRow } from "@/lib/estimates/types";

// ============================================================
// Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
// (plan Task P2). Pure-helper tests for resolveDocumentLines — the
// legacy-vs-priced decision behind the customer-document preview.
// ============================================================

function lineItem(overrides: Partial<EstimateLineItemRow>): EstimateLineItemRow {
  return {
    id: "li-1",
    estimate_id: "est-1",
    scope_library_id: null,
    name: "Shed removal",
    description: "",
    labor_hours: 0,
    dump_count: 0,
    materials_cost: 0,
    customer_price: 0,
    is_custom: false,
    sort_order: 0,
    created_at: "2026-09-08T00:00:00.000Z",
    ...overrides,
  };
}

describe("resolveDocumentLines", () => {
  it("zero lines -> a single fallback row, no legacy note", () => {
    const result = resolveDocumentLines([], 2500);
    expect(result).toEqual({
      lines: [{ name: "Demolition services", price: 2500, isCustom: false }],
      isLegacy: false,
    });
  });

  it("every line customer_price === 0 (legacy) -> a single fallback row WITH the legacy note", () => {
    const lines = [
      lineItem({ id: "li-1", name: "Shed removal", customer_price: 0 }),
      lineItem({ id: "li-2", name: "Concrete demo", customer_price: 0, is_custom: true }),
    ];
    const result = resolveDocumentLines(lines, 3000);
    expect(result).toEqual({
      lines: [{ name: "Demolition services", price: 3000, isCustom: false }],
      isLegacy: true,
    });
  });

  it("real per-line prices -> renders every line as-is, not legacy", () => {
    const lines = [
      lineItem({ id: "li-1", name: "Shed removal", customer_price: 1200, is_custom: false }),
      lineItem({ id: "li-2", name: "Concrete demo", customer_price: 800, is_custom: true }),
    ];
    const result = resolveDocumentLines(lines, 2000);
    expect(result).toEqual({
      lines: [
        { name: "Shed removal", price: 1200, isCustom: false },
        { name: "Concrete demo", price: 800, isCustom: true },
      ],
      isLegacy: false,
    });
  });

  it("a mixed set (some lines legitimately priced at $0, not all) is NOT treated as legacy", () => {
    const lines = [
      lineItem({ id: "li-1", name: "Shed removal", customer_price: 2000 }),
      lineItem({ id: "li-2", name: "Goodwill cleanup credit", customer_price: 0 }),
    ];
    const result = resolveDocumentLines(lines, 2000);
    expect(result.isLegacy).toBe(false);
    expect(result.lines).toEqual([
      { name: "Shed removal", price: 2000, isCustom: false },
      { name: "Goodwill cleanup credit", price: 0, isCustom: false },
    ]);
  });

  it("a single line at $0 (one line, legacy) is still treated as legacy", () => {
    const lines = [lineItem({ id: "li-1", name: "Shed removal", customer_price: 0 })];
    const result = resolveDocumentLines(lines, 1500);
    expect(result).toEqual({
      lines: [{ name: "Demolition services", price: 1500, isCustom: false }],
      isLegacy: true,
    });
  });

  it("uses the fallback price as given (caller decides quoted ?? total)", () => {
    // resolveDocumentLines itself doesn't know about quotedPrice/totalBid —
    // it just takes whatever number the caller resolved as `fallbackPrice`.
    expect(resolveDocumentLines([], 42).lines[0].price).toBe(42);
  });
});
