// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign, Session 18,
// 2026-09-08. PURE. Implements the L1/L2 review addenda's resume-time
// price-reconciliation rule, distinct from `wizardReducer.ts`'s PATCH
// (which unconditionally resets on a live Financial-step edit):
//
//   "On draft resume (`drafts/[id]/page.tsx` → wizard init) and on
//   entering Review, if `!state.pricesTouched` call
//   `resetLinePrices(state, calculatedBid)` with the CURRENT calculated
//   bid — rates may have changed since the draft was saved, and the
//   `quotedPrice === null ⇔ line sum == calculated bid` invariant is only
//   maintained by the writers. Never trust persisted even-split prices
//   blindly."
//
// When `pricesTouched` is true, this is a no-op — an estimator's real
// override survives a rate change untouched (the band's own
// `quotedPrice`-vs-`total` comparison already surfaces any resulting
// divergence honestly; see `TotalBand`).
// ============================================================

import type { Rates } from "@/lib/pricing";
import { resetLinePrices, type WizardState } from "@/lib/estimates/wizard";
import { calculatedBidForState } from "./estimateInputs";

export function reconcileUntouchedPrices(state: WizardState, rates: Rates): WizardState {
  if (state.pricesTouched) return state;
  const bid = calculatedBidForState(state, rates);
  return resetLinePrices(state, bid);
}
