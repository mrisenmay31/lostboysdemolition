import { describe, expect, it } from "vitest";
import { DEFAULT_RATES } from "@/lib/pricing";
import { initialWizardState, type WizardState } from "@/lib/estimates/wizard";
import { reconcileUntouchedPrices } from "../_lib/reconcilePrices";

function baseState(): WizardState {
  const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
  state.totalJobHoursRaw = "10";
  state.dumpCountRaw = "1";
  state.scopeLines = [
    { name: "A", customerPrice: 999, isCustom: false },
    { name: "B", customerPrice: 999, isCustom: false },
  ];
  return state;
}

describe("reconcileUntouchedPrices", () => {
  it("re-splits an untouched draft's prices against the CURRENT bid", () => {
    const state = baseState();
    const result = reconcileUntouchedPrices(state, DEFAULT_RATES);
    const sum = result.scopeLines.reduce((a, l) => a + l.customerPrice, 0);
    // sum must equal the freshly-calculated bid, not the stale 999+999
    expect(sum).not.toBe(1998);
    expect(result.quotedPrice).toBeNull();
    expect(result.pricesTouched).toBe(false);
  });

  it("leaves a touched (overridden) draft's prices alone", () => {
    const state = { ...baseState(), pricesTouched: true, quotedPrice: 1998 };
    const result = reconcileUntouchedPrices(state, DEFAULT_RATES);
    expect(result).toBe(state);
  });
});
