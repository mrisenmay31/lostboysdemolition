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

  it("SET_STEP updates only the step (no reconciliation for a non-Review step)", () => {
    const state = initialReducerState({ data: baseWizardState(), step: 1 });
    const next = reducer(state, { type: "SET_STEP", step: 2 });
    expect(next.step).toBe(2);
    expect(next.data.scopeLines).toEqual(state.data.scopeLines); // untouched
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

// Fix round 1 (adversarial review, C3): SET_STEP reconciles untouched line
// prices INLINE the moment step 4 is entered, so Review's first render is
// already correct — this is the reducer-level half of the fix (the other
// half, LinePriceRow's own resync, is a component concern with no pure
// logic to test here).
describe("wizardReducer SET_STEP -> 4 reconciliation (C3)", () => {
  const reducer = createWizardReducer(DEFAULT_RATES);

  it("re-splits STALE line prices (e.g. a revise's parent prices) the moment step 4 is entered", () => {
    // Simulates the revise bug exactly: real scope lines carrying the
    // PARENT's prices (summing to 999, nowhere near this state's actual
    // calculated bid), pricesTouched still false (never edited in THIS
    // session).
    const stale: WizardState = {
      ...baseWizardState(),
      scopeLines: [
        { name: "A", customerPrice: 500, isCustom: false },
        { name: "B", customerPrice: 499, isCustom: false },
      ],
      pricesTouched: false,
      quotedPrice: null,
    };
    const state = initialReducerState({ data: stale, step: 3 });
    const next = reducer(state, { type: "SET_STEP", step: 4 });
    expect(next.step).toBe(4);
    const sum = next.data.scopeLines.reduce((a, l) => a + l.customerPrice, 0);
    expect(sum).not.toBe(999); // no longer the parent's stale total
    expect(next.data.quotedPrice).toBeNull(); // matches the freshly-split sum
  });

  it("leaves a TOUCHED override alone when entering step 4", () => {
    const touched: WizardState = {
      ...baseWizardState(),
      quotedPrice: 999,
      pricesTouched: true,
    };
    const state = initialReducerState({ data: touched, step: 3 });
    const next = reducer(state, { type: "SET_STEP", step: 4 });
    expect(next.data).toBe(touched); // same reference — reconcileUntouchedPrices no-ops
  });

  it("does not reconcile when transitioning to steps other than 4", () => {
    const stale: WizardState = {
      ...baseWizardState(),
      scopeLines: [{ name: "A", customerPrice: 999, isCustom: false }],
      pricesTouched: false,
    };
    const state = initialReducerState({ data: stale, step: 1 });
    const next = reducer(state, { type: "SET_STEP", step: 2 });
    expect(next.data.scopeLines[0].customerPrice).toBe(999); // untouched
  });
});

describe("wizardReducer ghlIdentity (C1) + RESET (I2)", () => {
  const reducer = createWizardReducer(DEFAULT_RATES);
  const identity = { ghlContactId: "contact-1", ghlOpportunityId: "opp-1" };

  it("initialReducerState seeds ghlIdentity, defaulting to null", () => {
    expect(initialReducerState({ data: baseWizardState(), step: 1 }).ghlIdentity).toBeNull();
    expect(
      initialReducerState({ data: baseWizardState(), step: 1, ghlIdentity: identity }).ghlIdentity,
    ).toBe(identity);
  });

  // W fix round 2 (item 2): drafts/[id]/page.tsx passes the resumed row's
  // own updated_at so a remounted wizard shows "Saved · <time>"
  // immediately instead of blank until the next save.
  it("initialReducerState seeds draftSavedAt, defaulting to null", () => {
    expect(initialReducerState({ data: baseWizardState(), step: 1 }).draftSavedAt).toBeNull();
    expect(
      initialReducerState({
        data: baseWizardState(),
        step: 1,
        draftSavedAt: "2026-09-08T15:04:00.000Z",
      }).draftSavedAt,
    ).toBe("2026-09-08T15:04:00.000Z");
  });

  it("no action other than RESET ever changes ghlIdentity", () => {
    const state = initialReducerState({ data: baseWizardState(), step: 1, ghlIdentity: identity });
    const afterPatch = reducer(state, { type: "PATCH", patch: { jobName: "X" } });
    expect(afterPatch.ghlIdentity).toBe(identity);
    const afterStep = reducer(state, { type: "SET_STEP", step: 2 });
    expect(afterStep.ghlIdentity).toBe(identity);
  });

  it("RESET clears draftId/draftSavedAt/error/ghlIdentity and returns to step 1 with fresh data", () => {
    const dirty = {
      ...initialReducerState({ data: baseWizardState(), step: 4, ghlIdentity: identity }),
      draftId: "draft-1",
      draftSavedAt: "2026-09-08T15:04:00.000Z",
      error: "boom",
      saving: true,
    };
    const freshData = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    const next = reducer(dirty, { type: "RESET", data: freshData });
    expect(next).toEqual({
      data: freshData,
      step: 1,
      draftId: null,
      draftSavedAt: null,
      saving: false,
      error: null,
      ghlIdentity: null,
    });
  });
});
