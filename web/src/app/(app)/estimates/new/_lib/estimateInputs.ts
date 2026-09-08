// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign, Session 18,
// 2026-09-08, spec §3 Step 3 "Total-bid band". PURE (no React, no
// Supabase) — this file is the one place that turns a `WizardState`'s raw
// Financial-step fields into the `EstimateInputs` shape `computeEstimate()`
// (the golden-321 engine) actually takes, and derives the live "calculated
// bid" the wizard needs constantly (band headline, resetLinePrices calls,
// step-4 line editing). Mirrors `wizard.ts`'s `wizardStateToEstimateDraft`
// jobSpecificCosts derivation exactly (lump vs. breakdown-sum, both
// cent-rounded) so the LIVE preview and the value actually persisted at
// save time can never diverge.
// ============================================================

import { roundToCent, type EstimateInputs, type Rates } from "@/lib/pricing";
import { computeEstimate } from "@/lib/pricing";
import { parseNonNegativeDecimal } from "@/lib/estimates/builderLogic";
import { breakdownSum, type WizardState } from "@/lib/estimates/wizard";

/**
 * Derives the engine's `EstimateInputs` from the wizard's raw Financial-
 * step text fields. `laborMethod` is always `"total_hours"` — the redesign
 * removes the days×crew labor method from the UI entirely (spec §3 Step 3:
 * "used on 1 of 321 real estimates"), so there is no branch here for it.
 */
export function wizardStateToEstimateInputs(state: WizardState): EstimateInputs {
  const jobSpecificCosts = state.breakdownOpen
    ? roundToCent(
        breakdownSum({
          materials: parseNonNegativeDecimal(state.breakdown.materialsRaw),
          rentals: parseNonNegativeDecimal(state.breakdown.rentalsRaw),
          subcontractors: parseNonNegativeDecimal(state.breakdown.subcontractorsRaw),
          otherDirect: parseNonNegativeDecimal(state.breakdown.otherDirectRaw),
        }),
      )
    : roundToCent(parseNonNegativeDecimal(state.otherJobCostsRaw));

  return {
    laborMethod: "total_hours",
    totalJobHours: parseNonNegativeDecimal(state.totalJobHoursRaw),
    dumpCount: parseNonNegativeDecimal(state.dumpCountRaw),
    jobSpecificCosts,
    markupPct: state.markupPct,
  };
}

/** The live "calculated bid" for the CURRENT state — what the Total-bid
 *  band shows, and what `resetLinePrices`/`applyLineEdit` split against.
 *  Recomputing this from scratch on every state change (rather than
 *  caching it in `WizardState`) is deliberate: it is cheap, pure, and
 *  guarantees the band can never show a number the state itself
 *  disagrees with. */
export function calculatedBidForState(state: WizardState, rates: Rates): number {
  return computeEstimate(wizardStateToEstimateInputs(state), rates).totalBid;
}
