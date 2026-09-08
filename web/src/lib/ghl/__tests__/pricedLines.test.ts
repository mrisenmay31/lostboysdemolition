import { describe, expect, it } from "vitest";
import { resolvePricedLines } from "@/lib/ghl/pricedLines";

// Estimate redesign, Session 18, 2026-09-08, G1 fix 0 — coordinator
// addendum ruling: re-pushing a pre-redesign estimate (every live estimate
// today; every line's customer_price is 0 under the old schema) must not
// send the customer a document full of $0.00 lines. See pricedLines.ts's
// header for the full rationale.

interface Fixture {
  name: string;
  customer_price: number | null | undefined;
}

function line(name: string, customer_price: number | null | undefined): Fixture {
  return { name, customer_price };
}

describe("resolvePricedLines", () => {
  it("falls back when there are no lines at all, with no dropped names", () => {
    const result = resolvePricedLines<Fixture>([], 895.36);
    expect(result).toEqual({
      usesFallback: true,
      fallbackName: "Demolition services",
      fallbackPrice: 895.36,
      droppedNames: [],
    });
  });

  it("falls back when every line's customer_price is 0 (the legacy re-push case), dropped names in the order given", () => {
    const lines = [line("Kitchen Demo", 0), line("Bathroom Demo", 0)];
    const result = resolvePricedLines(lines, 895.36);
    expect(result).toEqual({
      usesFallback: true,
      fallbackName: "Demolition services",
      fallbackPrice: 895.36,
      droppedNames: ["Kitchen Demo", "Bathroom Demo"],
    });
  });

  it("falls back for a single all-zero line too (indistinguishable from the multi-line legacy case)", () => {
    const result = resolvePricedLines([line("Haul Away", 0)], 500);
    expect(result).toEqual({
      usesFallback: true,
      fallbackName: "Demolition services",
      fallbackPrice: 500,
      droppedNames: ["Haul Away"],
    });
  });

  it("renders lines as-is, UNCHANGED, when at least one price is nonzero — including any individual $0 line", () => {
    const lines = [line("Kitchen Demo", 53.5), line("Haul Away", 0)];
    const result = resolvePricedLines(lines, 53.5);
    expect(result).toEqual({ usesFallback: false, lines });
  });

  it("renders a single priced line as itself", () => {
    const lines = [line("Kitchen Demo", 500)];
    const result = resolvePricedLines(lines, 500);
    expect(result).toEqual({ usesFallback: false, lines });
  });

  it("treats null customer_price as 0 for the all-zero check", () => {
    const result = resolvePricedLines([line("Kitchen Demo", null)], 100);
    expect(result.usesFallback).toBe(true);
  });

  it("treats undefined customer_price as 0 for the all-zero check", () => {
    const result = resolvePricedLines([line("Kitchen Demo", undefined)], 100);
    expect(result.usesFallback).toBe(true);
  });

  it("a null/undefined price alongside a real nonzero price is still a mixed (as-is) case", () => {
    const lines = [line("Kitchen Demo", null), line("Bathroom Demo", 100)];
    const result = resolvePricedLines(lines, 100);
    expect(result).toEqual({ usesFallback: false, lines });
  });

  it("preserves the given order — callers are responsible for sorting before calling", () => {
    const lines = [line("Z", 10), line("A", 20)];
    const result = resolvePricedLines(lines, 30);
    expect(result).toEqual({ usesFallback: false, lines });
  });
});
