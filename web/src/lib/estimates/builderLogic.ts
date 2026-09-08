// ============================================================
// Lost Boys Demolition — web app — estimate builder pure logic
//
// PURE — no React, no Supabase, no "server-only". Unit-testable without
// rendering any client component (no jsdom/RTL in this project — vitest
// runs in the `node` environment).
//
// estimate redesign, Session 18, 2026-09-08 (spec §3/§4): `deriveMode` and
// `sumLineItems` are REMOVED — they existed to support the old
// quick-vs-itemized reconciliation (header hours/dumps auto-populated from
// line item sums), which no longer exists now that line items are
// customer-priced and carry no hours/dumps/materials of their own. Their
// only caller was the pre-redesign `EstimateBuilder.tsx`, which lane W
// replaces.
// ============================================================

import type { EstimateFinancialDetailsRow, LineItemDraft } from "./types";

/**
 * Strips everything parseNonNegativeDecimal/isInvalidDecimalInput treat as
 * pure formatting rather than part of the number: surrounding whitespace,
 * thousands-separator commas, and any internal whitespace (so "1, 200" and
 * "1,200" behave identically). Shared by both functions below so their
 * notion of "cleaned up" can never drift apart.
 */
function cleanDecimalInput(raw: string): string {
  return raw.trim().replace(/[,\s]/g, "");
}

/**
 * Parses a raw decimal-input string into a finite, non-negative number for
 * computation. THE RAW STRING ITSELF stays the source of truth for what's
 * DISPLAYED in the input — this function only derives a number from it for
 * `computeEstimate()`/submission, it never writes anything back into the
 * field.
 *
 * Why this exists (Task 11 review Finding 1): `<input type="number">`'s
 * HTML value-sanitization algorithm returns `""` from `.value` for any
 * string that isn't a syntactically complete float — including legal
 * *intermediate* states of typing a fraction, like ".25" (the grammar
 * requires a digit before the decimal point) or "0.". Every one of those
 * keystrokes delivered `""` to a handler that mapped `"" -> 0`, so React
 * saw the state go 0 -> 0 -> 0 and (correctly) never re-rendered the
 * input — meaning the DOM was never told to fix itself, and the field
 * visibly showed ".25" while state, the live preview, and the persisted
 * row all silently held 0. The fix is structural, not a smarter parse:
 * builder inputs that need fractional entry hold their RAW TEXT in state
 * (via a `type="text" inputMode="decimal"` field, which the browser never
 * sanitizes) and call this function only to derive the number used for
 * math — so displayed text and computed value can never fight each other.
 *
 * Also tolerates thousands-separator commas ("1,200" -> 1200) and any
 * internal whitespace, via cleanDecimalInput — a free-text field takes
 * whatever an estimator's thumbs produce, and both are common ways people
 * type a job-specific-costs figure.
 */
export function parseNonNegativeDecimal(raw: string): number {
  const cleaned = cleanDecimalInput(raw);
  if (cleaned === "") return 0;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, parsed);
}

/**
 * True when `raw` is non-blank but still doesn't parse to a finite number
 * even after the same comma/whitespace cleanup `parseNonNegativeDecimal`
 * applies — e.g. "abc" or "1.2.3". Purely informational: it does NOT gate
 * anything (parseNonNegativeDecimal still treats unparseable input as `0`
 * for computation/submission, so a bad keystroke never blocks the live
 * preview or Save) — callers use this only to show a small inline "not a
 * number" hint next to the field, so mistyping doesn't fail silently.
 */
export function isInvalidDecimalInput(raw: string): boolean {
  if (raw.trim() === "") return false;
  const cleaned = cleanDecimalInput(raw);
  if (cleaned === "") return false;
  return !Number.isFinite(Number(cleaned));
}

/**
 * Assigns `sortOrder` = array index to every line item, discarding
 * whatever value (if any) it carried in. MUST be called at submit time,
 * not at add time (Task 11 review Finding 3): assigning `sortOrder =
 * prev.length` when a line item is added goes stale the moment a MIDDLE
 * item is later removed — add A/B/C (sort_order 0/1/2), remove B, add D
 * (sort_order = prev.length = 2) leaves C and D both claiming sort_order
 * 2, permanently, since `estimate_line_items` rows are immutable once
 * written. Deriving fresh 0..n-1 values from the final array's order at
 * submit time makes a collision structurally impossible. Does not mutate
 * its input.
 */
export function assignSortOrders(items: readonly LineItemDraft[]): LineItemDraft[] {
  return items.map((item, index) => ({ ...item, sortOrder: index }));
}

/**
 * The `scope_library` row shape the builder's server shell (Task 11's
 * page.tsx) queries and hands to the client component. Not part of the
 * Task 8 data layer's types.ts because scope_library isn't versioned/
 * immutable like estimates — this is a builder-specific projection
 * (camelCase, only the columns the "Add scope" picker and its prefill
 * need).
 */
export interface ScopeLibraryItem {
  id: string;
  name: string;
  defaultDescription: string;
  defaultLaborHours: number;
  defaultDumpCount: number;
  /** NULL until Phase G seeds it from actuals — treat as 0 when prefilling. */
  defaultMaterialsCost: number | null;
  jobTypeApplicability: string[];
}

// estimate redesign, Session 18, 2026-09-08: field names renamed from
// materialsCostRaw/rentalsCostRaw/subcontractorsCostRaw/otherDirectCostRaw
// to materialsRaw/rentalsRaw/subcontractorsRaw/otherDirectRaw (dropping
// "Cost") to match WizardState.breakdown's field names exactly —
// WizardState's breakdown keys mirror otherJobCostsBreakdown's
// (materials/rentals/subcontractors/otherDirect), not the old per-field
// draft names. wizard.ts's wizardStateFromEstimateDetail calls this
// function (and uses its return value verbatim) only when the parent's
// financialDetails carries a REAL breakdown (materials/rentals/
// subcontractors sum > 0) — see that function's fix-round-1 doc comment;
// when there's no real breakdown, wizardStateFromEstimateDetail seeds
// `state.breakdown` with plain "0"s instead of calling this function.
export interface ReviseCostDefaults {
  materialsRaw: string;
  rentalsRaw: string;
  subcontractorsRaw: string;
  otherDirectRaw: string;
}

/**
 * Fix round F5 (`[id]/revise/page.tsx`'s builder-initial-values seeding):
 * the "revise" flow preloads the four economic-plan category cost fields
 * from the PARENT version's `estimate_financial_details` row. That row is
 * null only for a pre-Task-2 LEGACY estimate — one created via the v1
 * `create_estimate_with_items` RPC, before `estimate_financial_details`
 * existed — which has no category breakdown at all, only the parent's
 * single aggregate `job_specific_costs` figure.
 *
 * Zeroing all four fields in that case (the previous behavior) silently
 * DROPPED that aggregate the moment the revise builder recomputes
 * `jobSpecificCosts = materials + rentals + subcontractors + otherDirect`
 * (now `wizard.ts`'s `wizardStateToEstimateDraft`, formerly
 * `EstimateBuilder.tsx`) — the revised estimate would reprice as though
 * the legacy job had zero material/rental/subcontractor/other cost,
 * silently discounting it. Folding the whole legacy amount into
 * `otherDirect` instead is the one placement that preserves the parent's
 * aggregate EXACTLY (`0 + 0 + 0 + jobSpecificCosts == jobSpecificCosts`)
 * while still giving the estimator a real, editable starting number —
 * "other" reads honestly as "uncategorized legacy cost", not a guess at
 * which of the three real categories it belonged to.
 */
export function resolveReviseCostDefaults(
  jobSpecificCosts: number,
  financialDetails: Pick<
    EstimateFinancialDetailsRow,
    "materials_cost" | "rentals_cost" | "subcontractors_cost" | "other_direct_cost"
  > | null,
): ReviseCostDefaults {
  if (!financialDetails) {
    return {
      materialsRaw: "0",
      rentalsRaw: "0",
      subcontractorsRaw: "0",
      otherDirectRaw: String(jobSpecificCosts),
    };
  }
  return {
    materialsRaw: String(financialDetails.materials_cost),
    rentalsRaw: String(financialDetails.rentals_cost),
    subcontractorsRaw: String(financialDetails.subcontractors_cost),
    otherDirectRaw: String(financialDetails.other_direct_cost),
  };
}
