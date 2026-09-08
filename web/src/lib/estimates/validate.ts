// ============================================================
// Lost Boys Demolition — web app — estimate draft validation
//
// PURE — no imports of repo.ts/rates.ts/auth.ts, no Supabase, no
// "server-only". Exercised directly by vitest with zero mocking.
//
// Two independent checks live here:
//   1. validateEstimateDraft — structural zod schema + the currency-in-
//      scope-text rule. This runs BEFORE computeEstimate() in repo.ts's
//      pipeline, so it never sees total_bid.
//   2. validateQuoteOverride — the override-reason rule
//      ("quoted_price differs from total_bid -> reason required"). This
//      needs total_bid, which only exists AFTER computeEstimate() runs
//      (create path) or already lives on the DB row (updateQuote path).
//      It's therefore a separate pure function, called by repo.ts once
//      totalBid is known, rather than folded into the draft schema above.
//      This mirrors the DB CHECK `quote_override_reason_required` and the
//      update_estimate_quote RPC's procedural raise — UI/app enforces it
//      first for a friendly error, the RPC is the backstop.
//
// estimate redesign, Session 18, 2026-09-08 (spec §3 Step 4 / §4): line
// items are now customer-priced ("Line items become customer lines") —
// the old itemized-mode reconciliation (header hours/dumps/materials must
// sum to the line items') is GONE, since line items no longer carry
// hours/dumps/materials at all. In its place: a line's `name`/
// `description` may never contain a currency amount, because that text is
// copied verbatim into the crew-visible `jobs.scope_summary` at
// scheduling (spec §4 "No pricing in scope text").
// ============================================================

import { z } from "zod";
import type { EstimateDraft, QuoteOverrideCheck, ValidationResult } from "./types";

// Reconciliation tolerance for the breakdown-sum check below — matches
// the pre-redesign reconciliation's "to 0.01" tolerance, absorbing
// float/rounding noise from client-side sums without letting a real
// mismatch (e.g. a forgotten category) slip through.
const RECONCILE_EPSILON = 0.01;

function nonNegativeNumber(label: string) {
  // z.number() already rejects NaN/Infinity by default (zod v4) — no
  // separate finiteness refine needed. .nonnegative() is the HARD
  // REQUIREMENT from Task 10's review: reject negative labor_hours,
  // dump_count, materials_cost, total_job_hours, days_at_job,
  // num_employees, job_specific_costs, markup_pct on any line or header.
  return z.number({ error: () => `${label} must be a number` }).nonnegative(`${label} must be >= 0`);
}

// estimate redesign, Session 18, 2026-09-08, spec §4 "No pricing in scope
// text": matches a `$` immediately (optionally one space) before a digit,
// or a bare number followed by "usd"/"dollars" — e.g. "$500", "$ 500",
// "500 usd", "12.50 dollars". Case-insensitive.
//
// Exported as of the final fix wave (Session 20, 2026-09-08,
// final-review.md Minor #4): ScopePicker now runs this SAME pattern
// client-side, at Step 1's custom-line input, so the estimator hears the
// rule immediately rather than only at Step 4 Save — see
// ScopePicker.tsx's `scopeLineHasCurrency` for the pure helper that
// wraps it. The RPC itself has no currency check (service-role-only; the
// app boundary — this schema — is its sole caller), so this remains the
// one place the rule is enforced; ScopePicker's early check is a UX
// improvement, not a second enforcement point.
export const CURRENCY_IN_TEXT_PATTERN = /\$\s?\d|\b\d+(\.\d{2})?\s?(usd|dollars)\b/i;
const CURRENCY_IN_TEXT_MESSAGE = "must not contain a currency amount (scope text is crew-visible)";

function rejectCurrencyInText(value: string | undefined, ctx: z.RefinementCtx, path: (string | number)[]) {
  if (value && CURRENCY_IN_TEXT_PATTERN.test(value)) {
    ctx.addIssue({ code: "custom", message: CURRENCY_IN_TEXT_MESSAGE, path });
  }
}

export const lineItemDraftSchema = z
  .object({
    scopeLibraryId: z.string().nullish(),
    name: z.string().min(1, "line item name is required"),
    description: z.string().optional().default(""),
    customerPrice: nonNegativeNumber("customerPrice"),
    isCustom: z.boolean(),
    sortOrder: z.number().int().nonnegative("sortOrder must be >= 0").optional().default(0),
  })
  .superRefine((line, ctx) => {
    rejectCurrencyInText(line.name, ctx, ["name"]);
    rejectCurrencyInText(line.description, ctx, ["description"]);
  });

// estimate redesign, Session 18, 2026-09-08, spec §4 "Economics" — the
// optional "+ Break it down" disclosure. When present, its four
// categories must sum to jobSpecificCosts (the superRefine below); when
// absent, jobSpecificCosts is the estimator's direct lump entry.
const otherJobCostsBreakdownSchema = z.object({
  materials: nonNegativeNumber("otherJobCostsBreakdown.materials"),
  rentals: nonNegativeNumber("otherJobCostsBreakdown.rentals"),
  subcontractors: nonNegativeNumber("otherJobCostsBreakdown.subcontractors"),
  otherDirect: nonNegativeNumber("otherJobCostsBreakdown.otherDirect"),
});

const baseEstimateDraftSchema = z.object({
  jobNumber: z.string().nullish(),
  jobName: z.string().nullish(),
  clientName: z.string().nullish(),
  clientType: z.enum(["Contractor", "Homeowner"]).nullish(),
  clientEmail: z.string().nullish(),
  clientPhone: z.string().nullish(),
  jobAddress: z.string().nullish(),
  city: z.string().nullish(),
  jobType: z.enum(["Residential", "Commercial"]).nullish(),
  // Final fix wave (Session 20, 2026-09-08, final-review.md Minor #8):
  // regexed the same way requestedStartDate is (below) — an unregexed
  // estimateDate reaching Postgres's `date` column surfaced the DB's raw
  // "invalid input syntax for type date" instead of a friendly message.
  // Browsers' `<input type=date>` (the wizard's own source for this
  // field) never produces a non-ISO string, but this schema is the app
  // boundary regardless of caller — empty string is allowed alongside
  // null/undefined (`.nullish()`), matching `wizardStateToEstimateDraft`
  // passing `state.estimateDate` through verbatim as a plain string.
  estimateDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$|^$/, "estimateDate must be YYYY-MM-DD")
    .nullish(),
  jobDetails: z.string().nullish(),
  // estimate redesign, Session 18, 2026-09-08, spec §4 "Two new immutable
  // estimate columns".
  clientBusinessName: z.string().nullable(),
  // Fix round 1 (review-caught): requestedStartDate is a date, not free
  // text — this field is new to the redesign and has no other guard
  // against a malformed string reaching the DB `date` column.
  requestedStartDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "requestedStartDate must be YYYY-MM-DD")
    .nullable(),
  laborMethod: z.enum(["total_hours", "days_employees"]),
  totalJobHours: nonNegativeNumber("totalJobHours").nullish(),
  daysAtJob: nonNegativeNumber("daysAtJob").nullish(),
  numEmployees: nonNegativeNumber("numEmployees").nullish(),
  dumpCount: nonNegativeNumber("dumpCount"),
  jobSpecificCosts: nonNegativeNumber("jobSpecificCosts"),
  markupPct: nonNegativeNumber("markupPct"),
  otherJobCostsBreakdown: otherJobCostsBreakdownSchema.nullish(),
  quotedPrice: nonNegativeNumber("quotedPrice").nullish(),
  quoteOverrideReason: z.string().nullish(),
  status: z
    .enum(["draft", "sent", "accepted", "declined", "superseded", "historical"])
    .optional(),
  isPathB: z.boolean().optional().default(false),
  lineItems: z.array(lineItemDraftSchema).default([]),
});

/**
 * The draft schema. Cross-field rules that a plain per-key zod check can't
 * express live in `.superRefine`:
 *   - labor method fields required — mirrors the DB's `labor_method_fields`
 *     CHECK constraint, so a bad draft never reaches Postgres to fail there.
 *   - otherJobCostsBreakdown, when present, must sum to jobSpecificCosts
 *     (within RECONCILE_EPSILON) — spec §4 "Economics": the breakdown is a
 *     UI convenience over the single lump the pricing engine actually
 *     consumes as jobSpecificCosts, so the two can never silently diverge.
 *
 * estimate redesign, Session 18, 2026-09-08: the pre-redesign itemized-mode
 * reconciliation (header hours/dumps/materials must sum to the line
 * items') is REMOVED — line items no longer carry hours/dumps/materials at
 * all (they're customer-priced lines now; see LineItemDraft/
 * lineItemDraftSchema).
 */
export const estimateDraftSchema = baseEstimateDraftSchema.superRefine((draft, ctx) => {
  if (draft.laborMethod === "total_hours") {
    if (draft.totalJobHours === null || draft.totalJobHours === undefined) {
      ctx.addIssue({
        code: "custom",
        message: "totalJobHours is required when laborMethod is total_hours",
        path: ["totalJobHours"],
      });
    }
  } else if (draft.laborMethod === "days_employees") {
    if (draft.daysAtJob === null || draft.daysAtJob === undefined) {
      ctx.addIssue({
        code: "custom",
        message: "daysAtJob is required when laborMethod is days_employees",
        path: ["daysAtJob"],
      });
    }
    if (draft.numEmployees === null || draft.numEmployees === undefined) {
      ctx.addIssue({
        code: "custom",
        message: "numEmployees is required when laborMethod is days_employees",
        path: ["numEmployees"],
      });
    }
  }

  if (draft.otherJobCostsBreakdown) {
    const { materials, rentals, subcontractors, otherDirect } = draft.otherJobCostsBreakdown;
    const breakdownTotal = materials + rentals + subcontractors + otherDirect;
    if (Math.abs(breakdownTotal - draft.jobSpecificCosts) > RECONCILE_EPSILON) {
      ctx.addIssue({
        code: "custom",
        message: `otherJobCostsBreakdown (${breakdownTotal}) must equal jobSpecificCosts (${draft.jobSpecificCosts})`,
        path: ["otherJobCostsBreakdown"],
      });
    }
  }
});

/**
 * Parses and validates an unknown draft payload (the trust boundary between
 * the client and the server: actions.ts / repo.ts feed this whatever the
 * browser sent). Returns a discriminated result rather than throwing, so
 * callers decide how to surface field errors.
 */
export function validateEstimateDraft(input: unknown): ValidationResult {
  const result = estimateDraftSchema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data as EstimateDraft };
  }
  const errors = result.error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "(root)";
    return `${path}: ${issue.message}`;
  });
  return { success: false, errors };
}

/**
 * Pure override-reason rule. `quotedPrice` is compared to `totalBid` to
 * 2dp (matching the numeric(12,2) column and the RPC's own `round(...,2)`
 * normalization) so float noise never forces a spurious reason requirement.
 * A null/undefined quotedPrice always passes — clearing an override never
 * needs a reason, mirroring the RPC fixup (M-2).
 */
export function validateQuoteOverride(
  quotedPrice: number | null | undefined,
  totalBid: number,
  reason: string | null | undefined,
): QuoteOverrideCheck {
  if (quotedPrice === null || quotedPrice === undefined) {
    return { ok: true };
  }

  const roundedQuoted = Math.round(quotedPrice * 100) / 100;
  const roundedTotalBid = Math.round(totalBid * 100) / 100;

  if (roundedQuoted === roundedTotalBid) {
    return { ok: true };
  }

  if (reason === null || reason === undefined || reason.trim().length === 0) {
    return {
      ok: false,
      error: `quote_override_reason is required when quotedPrice (${roundedQuoted}) differs from total_bid (${roundedTotalBid})`,
    };
  }

  return { ok: true };
}

// DB-storage bound for `estimate_financial_details.planned_profit_pct`
// (`numeric(7,2)` — 5 digits before the decimal point, 2 after; max
// magnitude 99999.99).
const PLANNED_PROFIT_PCT_MAX = 99999.99;

/**
 * Review handoff #2 (Phase 1 plan, Session 2 lane 2d): "Clamp/reject the
 * extreme-pct edge before insert (planned_profit_pct is numeric(7,2) — a
 * tiny quote against a real cost overflows it)." REJECTS rather than
 * clamps — a clamped value would silently misreport the planning economics
 * (e.g. showing -99999.99% for a job that's actually losing 400000%),
 * which is worse than a clear validation error asking the estimator to
 * check their inputs. Called by repo.ts's computeAndCreate after
 * map.ts's mapDraftToEstimatePayload computes financialDetails, before the
 * create_estimate_with_items_v2 RPC call — a value out of range here would
 * otherwise surface as Postgres's raw "numeric field overflow" error.
 */
export function validatePlannedProfitPctBounds(pct: number): QuoteOverrideCheck {
  if (!Number.isFinite(pct) || Math.abs(pct) > PLANNED_PROFIT_PCT_MAX) {
    return {
      ok: false,
      error: `Planned profit % (${pct}) is outside the storable range (±${PLANNED_PROFIT_PCT_MAX}) — check materials/dump/processing costs against the quoted price.`,
    };
  }
  return { ok: true };
}
