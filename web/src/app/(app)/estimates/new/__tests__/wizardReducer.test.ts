import { describe, expect, it } from "vitest";
import { DEFAULT_RATES } from "@/lib/pricing";
import { initialWizardState, type WizardState } from "@/lib/estimates/wizard";
import { createWizardReducer, initialReducerState } from "../_lib/wizardReducer";

function baseWizardState(): WizardState {
  const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
  state.jobName = "Test job";
  state.totalJobHoursRaw = "10";
  state.dumpCountRaw = "1";
  state.scopeLines = [
    { name: "A", customerPrice: 5, isCustom: false },
    { name: "B", customerPrice: 5, isCustom: false },
  ];
  return state;
}

describe("wizardReducer PATCH", () => {
  const reducer = createWizardReducer(DEFAULT_RATES);

  it("merges the patch without touching prices when resetPrices is falsy", () => {
    const state = initialReducerState({ data: baseWizardState(), step: 1 });
    const next = reducer(state, { type: "PATCH", patch: { jobName: "New name" } });
    expect(next.data.jobName).toBe("New name");
    expect(next.data.scopeLines).toEqual(state.data.scopeLines); // untouched
  });

  it("re-splits line prices against the new bid when resetPrices is true", () => {
    const state = initialReducerState({ data: baseWizardState(), step: 3 });
    const next = reducer(state, {
      type: "PATCH",
      patch: { totalJobHoursRaw: "20" },
      resetPrices: true,
    });
    const sum = next.data.scopeLines.reduce((a, l) => a + l.customerPrice, 0);
    expect(sum).not.toBe(10); // no longer the stale 5+5
    expect(next.data.quotedPrice).toBeNull();
    expect(next.data.pricesTouched).toBe(false);
  });

  it("clears a prior manual override when a Financial field changes (mockup parity)", () => {
    const touched: WizardState = {
      ...baseWizardState(),
      quotedPrice: 999,
      pricesTouched: true,
      quoteReasonChip: "Rounded",
    };
    const state = initialReducerState({ data: touched, step: 3 });
    const next = reducer(state, { type: "PATCH", patch: { dumpCountRaw: "2" }, resetPrices: true });
    expect(next.data.pricesTouched).toBe(false);
    expect(next.data.quotedPrice).toBeNull();
    expect(next.data.quoteReasonChip).toBeNull();
  });
});

describe("wizardReducer APPLY_LINE_EDIT", () => {
  const reducer = createWizardReducer(DEFAULT_RATES);

  it("sets pricesTouched true and recomputes quotedPrice", () => {
    const state = initialReducerState({ data: baseWizardState(), step: 4 });
    const next = reducer(state, { type: "APPLY_LINE_EDIT", index: 0, price: 8 });
    expect(next.data.scopeLines[0].customerPrice).toBe(8);
    expect(next.data.pricesTouched).toBe(true);
    // 8 + 5 = 13, which does not equal the calculated bid for this state
    expect(next.data.quotedPrice).not.toBeNull();
  });
});

describe("wizardReducer bookkeeping actions", () => {
  const reducer = createWizardReducer(DEFAULT_RATES);

  it("SET_STEP updates only the step", () => {
    const state = initialReducerState({ data: baseWizardState(), step: 1 });
    expect(reducer(state, { type: "SET_STEP", step: 2 }).step).toBe(2);
  });

  it("SET_DRAFT_SAVED records the draft id and timestamp, clears saving/error", () => {
    const state = { ...initialReducerState({ data: baseWizardState(), step: 1 }), saving: true, error: "oops" };
    const next = reducer(state, {
      type: "SET_DRAFT_SAVED",
      draftId: "draft-1",
      savedAt: "2026-09-08T15:04:00.000Z",
    });
    expect(next.draftId).toBe("draft-1");
    expect(next.draftSavedAt).toBe("2026-09-08T15:04:00.000Z");
    expect(next.saving).toBe(false);
    expect(next.error).toBeNull();
  });

  it("SET_SAVING and SET_ERROR toggle their own fields only", () => {
    const state = initialReducerState({ data: baseWizardState(), step: 1 });
    expect(reducer(state, { type: "SET_SAVING", saving: true }).saving).toBe(true);
    expect(reducer(state, { type: "SET_ERROR", error: "bad" }).error).toBe("bad");
  });
});
