// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign, Session 18,
// 2026-09-08, plan Task W1. PURE — the wizard's `useReducer` state
// machine, factored out of `EstimateWizard.tsx` so its transition logic
// is unit-testable without jsdom (this repo's vitest runs in the `node`
// environment, no RTL). `EstimateWizard.tsx` is the only caller; it
// builds one reducer per mount via `createWizardReducer(ratesConfig)`
// (closing over the live rates so PATCH/APPLY_LINE_EDIT can compute the
// current calculated bid) and drives it with `useReducer`.
//
// PATCH is the one action every field-level onChange in every step
// dispatches. Its `resetPrices` flag is the wizard's implementation of
// spec §3 Step 3/4: "Any scope/hours/dumps/costs/markup change dispatches
// through resetLinePrices... so Review prices re-split" — set true for
// every Financial-step-affecting field (scope add/remove, hours, dumps,
// other-job-costs lump/breakdown, markup) and false for every other field
// (job name, client fields, notes, dates). This is UNCONDITIONAL — unlike
// the addenda's draft-resume/enter-Review rule (see `EstimateWizard.tsx`),
// a live edit to one of these fields always clears any prior manual line-
// price override, because the total being split just changed and the old
// split (and any reason a discount used to explain) no longer means
// anything. This matches the approved mockup's own demo JS exactly:
// `["#hours","#dumps","#jsc"].forEach(s=>...scope.forEach(l=>l.price=null))`.
// ============================================================

import type { Rates } from "@/lib/pricing";
import {
  applyLineEdit,
  resetLinePrices,
  type WizardState,
} from "@/lib/estimates/wizard";
import type { WizardStep } from "./stepQuery";
import { calculatedBidForState } from "./estimateInputs";

export interface WizardReducerState {
  data: WizardState;
  step: WizardStep;
  /** null until the first successful "Save as draft" (or when resuming an
   *  existing draft — seeded from the resume page). */
  draftId: string | null;
  /** `denverDateTime`-formatted ISO string of the last successful draft
   *  save, or null if never saved this session — drives the "Saved · 3:04
   *  PM" footer text. */
  draftSavedAt: string | null;
  saving: boolean;
  error: string | null;
}

export type WizardAction =
  | { type: "PATCH"; patch: Partial<WizardState>; resetPrices?: boolean }
  | { type: "SET_DATA"; data: WizardState }
  | { type: "APPLY_LINE_EDIT"; index: number; price: number }
  | { type: "SET_STEP"; step: WizardStep }
  | { type: "SET_DRAFT_SAVED"; draftId: string; savedAt: string }
  | { type: "SET_SAVING"; saving: boolean }
  | { type: "SET_ERROR"; error: string | null };

export function createWizardReducer(rates: Rates) {
  return function wizardReducer(state: WizardReducerState, action: WizardAction): WizardReducerState {
    switch (action.type) {
      case "PATCH": {
        const nextData = { ...state.data, ...action.patch };
        if (!action.resetPrices) {
          return { ...state, data: nextData };
        }
        const bid = calculatedBidForState(nextData, rates);
        return { ...state, data: resetLinePrices(nextData, bid) };
      }
      case "SET_DATA":
        return { ...state, data: action.data };
      case "APPLY_LINE_EDIT": {
        const bid = calculatedBidForState(state.data, rates);
        const { lines, quotedPrice } = applyLineEdit(state.data.scopeLines, action.index, action.price, bid);
        return {
          ...state,
          data: { ...state.data, scopeLines: lines, quotedPrice, pricesTouched: true },
        };
      }
      case "SET_STEP":
        return { ...state, step: action.step };
      case "SET_DRAFT_SAVED":
        return { ...state, draftId: action.draftId, draftSavedAt: action.savedAt, saving: false, error: null };
      case "SET_SAVING":
        return { ...state, saving: action.saving };
      case "SET_ERROR":
        return { ...state, error: action.error, saving: false };
      default:
        return state;
    }
  };
}

export function initialReducerState(opts: {
  data: WizardState;
  step: WizardStep;
  draftId?: string | null;
}): WizardReducerState {
  return {
    data: opts.data,
    step: opts.step,
    draftId: opts.draftId ?? null,
    draftSavedAt: null,
    saving: false,
    error: null,
  };
}
