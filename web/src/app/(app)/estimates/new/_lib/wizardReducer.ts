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
// the addenda's draft-resume/enter-Review rule, a live edit to one of
// these fields always clears any prior manual line-price override,
// because the total being split just changed and the old split (and any
// reason a discount used to explain) no longer means anything. This
// matches the approved mockup's own demo JS exactly:
// `["#hours","#dumps","#jsc"].forEach(s=>...scope.forEach(l=>l.price=null))`.
//
// Fix round 1 (adversarial review, C3): SET_STEP now reconciles untouched
// line prices INLINE, synchronously, the moment step 4 is entered — this
// used to happen a render-cycle later via a `useEffect` in
// `EstimateWizard.tsx` watching for the step-4 transition, which meant
// Review's FIRST render (and therefore `LinePriceRow`'s one-time raw-text
// initialization) could briefly see STALE prices (most visibly on
// revise, where `wizardStateFromEstimateDetail` seeds real scopeLines
// from the parent with real prices that may no longer sum to the
// freshly-recomputed bid). Doing it inside the reducer means Review is
// already correct by the time React renders it — no flash, no stale
// `LinePriceRow` mount. `reconcileUntouchedPrices` itself already no-ops
// when `pricesTouched` is true (returns the same object reference), so
// this is safe to call unconditionally on every transition INTO step 4.
// ============================================================

import type { Rates } from "@/lib/pricing";
import {
  applyLineEdit,
  resetLinePrices,
  type WizardState,
} from "@/lib/estimates/wizard";
import type { WizardStep } from "./stepQuery";
import { calculatedBidForState } from "./estimateInputs";
import { reconcileUntouchedPrices } from "./reconcilePrices";
import type { GhlFirstIdentity } from "../../actions";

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
  /** Fix round 1 (C1): captured ONCE at construction (`initialReducerState`)
   *  from the GHL-first entry point's server-resolved identity — never
   *  written by any action. Living here, not as a plain React prop read
   *  fresh on every render, is what makes it immune to the bug this fix
   *  closes: a `router.replace`-triggered server re-render that dropped
   *  `?ghlOpportunityId` from the URL used to silently turn a real
   *  `ghlIdentity` prop into `undefined` on an ALREADY-MOUNTED
   *  `EstimateWizard`, so a GHL-first estimate could save unlinked with no
   *  warning. Now that URL sync never touches unrelated query params (see
   *  `mergeStepQuery`) and never causes a server round-trip (`window.
   *  history.replaceState`, not `router.replace`) that hole is closed at
   *  the URL layer too — this field is the belt to that fix's suspenders. */
  ghlIdentity: GhlFirstIdentity | null;
}

export type WizardAction =
  | { type: "PATCH"; patch: Partial<WizardState>; resetPrices?: boolean }
  | { type: "SET_DATA"; data: WizardState }
  | { type: "APPLY_LINE_EDIT"; index: number; price: number }
  | { type: "SET_STEP"; step: WizardStep }
  | { type: "SET_DRAFT_SAVED"; draftId: string; savedAt: string }
  | { type: "SET_SAVING"; saving: boolean }
  | { type: "SET_ERROR"; error: string | null }
  /** Fix round 1 (I2): "New estimate" (create mode only) dispatches this
   *  instead of a PATCH — a plain field patch would leave `draftId`/
   *  `draftSavedAt`/`error`/`ghlIdentity` from the JUST-COMPLETED save
   *  behind, so the next "Save as draft" click would silently try to
   *  update the OLD (now-promoted) draft row, and a GHL-first identity
   *  from the finished estimate would double-link the next one. */
  | { type: "RESET"; data: WizardState };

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
      case "SET_STEP": {
        const data =
          action.step === 4 ? reconcileUntouchedPrices(state.data, rates) : state.data;
        return { ...state, step: action.step, data };
      }
      case "SET_DRAFT_SAVED":
        return { ...state, draftId: action.draftId, draftSavedAt: action.savedAt, saving: false, error: null };
      case "SET_SAVING":
        return { ...state, saving: action.saving };
      case "SET_ERROR":
        return { ...state, error: action.error, saving: false };
      case "RESET":
        return {
          data: action.data,
          step: 1,
          draftId: null,
          draftSavedAt: null,
          saving: false,
          error: null,
          ghlIdentity: null,
        };
      default:
        return state;
    }
  };
}

export function initialReducerState(opts: {
  data: WizardState;
  step: WizardStep;
  draftId?: string | null;
  /** W fix round 2 (item 2): `drafts/[id]/page.tsx` passes the resumed
   *  row's own `updated_at` here so a REMOUNTED wizard (the one-time
   *  `router.replace` flip to `/estimates/drafts/<id>` is a real
   *  navigation, not a same-instance URL rewrite) shows "Saved · <time>"
   *  immediately instead of blank until the next save. */
  draftSavedAt?: string | null;
  ghlIdentity?: GhlFirstIdentity | null;
}): WizardReducerState {
  return {
    data: opts.data,
    step: opts.step,
    draftId: opts.draftId ?? null,
    draftSavedAt: opts.draftSavedAt ?? null,
    saving: false,
    error: null,
    ghlIdentity: opts.ghlIdentity ?? null,
  };
}
