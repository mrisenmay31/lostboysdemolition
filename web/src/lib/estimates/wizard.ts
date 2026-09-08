// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign wizard logic
//
// estimate redesign, Session 18, 2026-09-08, spec §3 "The flow" / §4 "Data
// and rules". PURE — no React, no Supabase, no "server-only", no I/O.
// This is the ONE module every other lane (W's reducer, drafts persistence,
// GHL push) treats as the wizard's canonical serialisable form state:
// `WizardState` is exactly what `estimate_drafts.payload` stores and what
// the wizard's client-side reducer holds moment to moment. Everything a
// step needs to know — whether it can advance, how to split/edit line
// prices, how to derive the six economics inputs, how to convert to/from
// an `EstimateDraft`/`EstimateDetail` — lives here so it's testable without
// jsdom (this repo's vitest runs in the `node` environment, no RTL).
//
// Money in WizardState is split two ways, deliberately:
//   - Financial-step numeric text fields (totalJobHoursRaw, dumpCountRaw,
//     otherJobCostsRaw, the breakdown's four *Raw fields) are RAW DECIMAL
//     STRINGS, not numbers — same rationale as builderLogic.ts's
//     parseNonNegativeDecimal (an <input type="number"> sanitizes away
//     legal intermediate typing states like ".25", so the raw string is
//     the source of truth for what's DISPLAYED; parseNonNegativeDecimal
//     only derives the number used for computation/submission).
//   - Everything else money-shaped (line item customerPrice, quotedPrice)
//     is a plain cent-valued `number`, matching LineItemDraft/EstimateDraft.
// ============================================================

import { roundToCent, type EstimateOutputs } from "@/lib/pricing";
import { z } from "zod";
import { parseNonNegativeDecimal, resolveReviseCostDefaults } from "./builderLogic";
import type { ClientType, EstimateDetail, EstimateDraft, JobType, LineItemDraft } from "./types";

// ---------------------------------------------------------------
// Quote-override reason chips (spec §3 Step 4 "reason chip row").
// ---------------------------------------------------------------

export const QUOTE_REASON_CHIPS = ["Rounded", "Competitive", "Customer budget", "Other…"] as const;

// ---------------------------------------------------------------
// WizardState — the wizard's full serialisable form state.
// ---------------------------------------------------------------

export type MarkupChip = "20" | "25" | "30" | "35" | "other";

/** The "+ Break it down" disclosure's raw text fields (spec §3 Step 3),
 *  one per `EstimateDraft.otherJobCostsBreakdown` category — same
 *  raw-decimal-string convention as the other Financial-step fields. */
export interface WizardBreakdownRaw {
  materialsRaw: string;
  rentalsRaw: string;
  subcontractorsRaw: string;
  otherDirectRaw: string;
}

export interface WizardState {
  /** Bumped only if this shape ever needs a breaking migration —
   *  `parseWizardState` can key off it once a second version exists. */
  schemaVersion: 1;

  // ---- Job (Step 1) ----
  jobName: string;
  jobAddress: string;
  city: string;
  jobType: JobType | null;
  scopeLines: LineItemDraft[];
  /** ISO date (YYYY-MM-DD); defaults to today (see initialWizardState). */
  estimateDate: string;
  requestedStartDate: string | null;
  /** Additional notes — becomes the customer-facing document description. */
  jobDetails: string;

  // ---- Client (Step 2) ----
  clientName: string;
  clientType: ClientType | null;
  /** Shown only for Contractor (spec §3 Step 2) — kept populated even if
   *  clientType later flips back to Homeowner, so re-toggling never loses
   *  what was typed. */
  clientBusinessName: string;
  clientPhone: string;
  clientEmail: string;

  // ---- Financial (Step 3) ----
  totalJobHoursRaw: string;
  dumpCountRaw: string;
  otherJobCostsRaw: string;
  /** True once "+ Break it down" has been opened — the breakdown fields
   *  become the source of truth for jobSpecificCosts instead of the lump
   *  (see wizardStateToEstimateDraft / deriveEconomics). */
  breakdownOpen: boolean;
  breakdown: WizardBreakdownRaw;
  markupPct: number;
  /** Which chip (if any) produced the current markupPct — "other" once a
   *  free-typed percent no longer matches one of the four preset chips. */
  markupChip: MarkupChip;

  // ---- Review (Step 4) ----
  /** True once the estimator has manually edited any line price (i.e. the
   *  prices have diverged from the last even split resetLinePrices made).
   *  W uses this to know whether recomputing the band should silently
   *  re-split prices or leave a manual edit alone. */
  pricesTouched: boolean;
  /** Cent-rounded sum of scopeLines' customerPrice when it differs from
   *  the calculated bid to the cent; null when it matches (no override) —
   *  see applyLineEdit/resetLinePrices, which are the only writers of this
   *  field.
   *
   *  This nullness invariant is a snapshot, not a live guarantee: it holds
   *  only as of the last time `calculatedBid` was known and either
   *  `resetLinePrices` or `applyLineEdit` ran against it. If hours/dumps/
   *  costs/markup/rates change afterward (including resuming a draft
   *  against since-changed `pricing_variables`) without a matching
   *  `resetLinePrices` call, `quotedPrice: null` can go stale relative to
   *  a freshly recomputed bid. Consumers resuming a draft (W) MUST call
   *  `resetLinePrices` whenever `!pricesTouched`, so an untouched draft's
   *  prices always re-derive from the current bid rather than replaying a
   *  possibly-stale split. */
  quotedPrice: number | null;
  quoteReasonChip: string | null;
  quoteReasonText: string;
  /** Path B = internal record only, no proposal doc pushed (spec §3 Step 4
   *  "Record only" switch). */
  isPathB: boolean;

  /**
   * W fix round 3 (2026-09-08, review `task-W-review-2.md` New Breakage):
   * the GHL-first identity captured on `/estimates/new?ghlOpportunityId=`
   * (see `new/page.tsx`), now carried IN the serialisable draft payload —
   * not just as a separate `EstimateWizard` prop. Round 2's real
   * `router.replace` flip to `/estimates/drafts/<id>` (necessary to fix
   * the round-1 remount bug) has no way to carry an arbitrary query param
   * like `?ghlOpportunityId=` through a clean URL, and a draft resumed
   * from the drafts LIST never had a URL carrying it in the first place —
   * so identity has to travel with the DATA, the only thing both paths
   * share. Optional (not every draft is GHL-first) and every sub-field
   * tolerant of drift (`ghlContactId` may be absent — GHL contacts aren't
   * guaranteed on every opportunity) since a stored draft is only as
   * trustworthy as whatever wrote it; `parseWizardState` sanitizes garbage
   * to `null` rather than failing the whole parse over one bad sub-field.
   * `null`/absent means "no GHL identity to link" — the same meaning
   * `undefined` carries on the `EstimateWizard.ghlIdentity` prop today. */
  ghlIdentity?: { ghlContactId?: string | null; ghlOpportunityId: string } | null;
}

// ---------------------------------------------------------------
// stepIsComplete — Back/Next gating (spec §3).
// ---------------------------------------------------------------

/**
 * Same comma/whitespace tolerance as builderLogic.ts's
 * parseNonNegativeDecimal, but this one does NOT collapse a blank or
 * unparseable string to 0 — stepIsComplete needs to tell "the estimator
 * hasn't entered a number yet" (incomplete) apart from "the estimator
 * entered 0" (complete, zero hours/dumps is legal). Not exported: this
 * distinction is local to step-completeness gating, not a general-purpose
 * parse helper (that's parseNonNegativeDecimal's job).
 */
function isNonBlankNonNegativeFinite(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed === "") return false;
  const cleaned = trimmed.replace(/[,\s]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0;
}

/**
 * Gates Back/Next per step (spec §3):
 *   Step 1 (Job): jobName non-blank — scope may be empty (a job can go out
 *     with zero scope lines; the review step falls back to a single
 *     "Demolition services" line at the full price for the CUSTOMER
 *     DOCUMENT only, but never stores a synthetic line — see
 *     wizardStateToEstimateDraft).
 *   Step 2 (Client): clientName non-blank.
 *   Step 3 (Financial): totalJobHoursRaw and dumpCountRaw must each parse
 *     to a finite number >= 0 (blank = incomplete, not "0"), and markupPct
 *     must be finite >= 0.
 *   Step 4 (Review): a reason is required whenever quotedPrice is non-null.
 *     quotedPrice is ONLY ever non-null when the line-price sum differs
 *     from the calculated bid to the cent (applyLineEdit/resetLinePrices'
 *     contract), so there's no separate "differs from calculated" check
 *     here — the field's own nullness already encodes that. A reason
 *     counts as present when quoteReasonChip is a chip other than
 *     "Other…", OR quoteReasonChip is "Other…" and quoteReasonText is
 *     non-blank.
 */
export function stepIsComplete(
  step: 1 | 2 | 3 | 4,
  state: WizardState,
): { ok: boolean; missing: string[] } {
  const missing: string[] = [];

  if (step === 1) {
    if (state.jobName.trim() === "") missing.push("jobName");
  } else if (step === 2) {
    if (state.clientName.trim() === "") missing.push("clientName");
  } else if (step === 3) {
    if (!isNonBlankNonNegativeFinite(state.totalJobHoursRaw)) missing.push("totalJobHoursRaw");
    if (!isNonBlankNonNegativeFinite(state.dumpCountRaw)) missing.push("dumpCountRaw");
    if (!Number.isFinite(state.markupPct) || state.markupPct < 0) missing.push("markupPct");
  } else if (step === 4) {
    if (state.quotedPrice !== null) {
      const hasChip = state.quoteReasonChip !== null && state.quoteReasonChip !== "Other…";
      const hasFreeText = state.quoteReasonChip === "Other…" && state.quoteReasonText.trim() !== "";
      if (!hasChip && !hasFreeText) missing.push("quoteReason");
    }
  }

  return { ok: missing.length === 0, missing };
}

// ---------------------------------------------------------------
// Line pricing — even split, per-line edit, breakdown sum.
// ---------------------------------------------------------------

/**
 * Largest-remainder split of `totalCents` into `n` non-negative integer
 * cent amounts that sum EXACTLY to `totalCents` — the only split algorithm
 * that can make that guarantee for an arbitrary total/n pair (a naive
 * `total/n` division leaves a fractional cent nowhere to go). The base
 * share (`floor(total/n)`) goes to every line; the `total - base*n`
 * leftover cents are handed out one each, front-loaded onto the first
 * that-many lines. n<=0 returns `[]` (nothing to split across); n=1
 * returns `[totalCents]` (nothing to split at all).
 *
 * PRECONDITION: `totalCents` should already be an integer count of cents
 * (callers pass `Math.round(roundToCent(x) * 100)`). Fix round 1
 * (review-caught): a fractional or non-finite `totalCents` is now handled
 * defensively rather than silently misdistributing — a non-finite value
 * (`NaN`/`Infinity`) returns `[]`, and any other fractional value is
 * `Math.round`ed to the nearest cent before splitting.
 */
export function splitEvenCents(totalCents: number, n: number): number[] {
  if (n <= 0 || !Number.isFinite(totalCents)) return [];
  const rounded = Math.round(totalCents);
  const base = Math.floor(rounded / n);
  const remainder = rounded - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < remainder ? 1 : 0));
}

/**
 * Applies one line-price edit (spec §3 Step 4 "Editing any line sets the
 * quoted price to the new line sum"): sets `lines[index].customerPrice`
 * (cent-rounded), then re-sums every line's customerPrice. The returned
 * `quotedPrice` is that cent-rounded sum, UNLESS it now matches
 * `calculatedBid` to the cent — in which case it's `null` (no override:
 * the estimator edited prices right back to the calculated total). Does
 * not mutate `lines`.
 */
export function applyLineEdit(
  lines: LineItemDraft[],
  index: number,
  price: number,
  calculatedBid: number,
): { lines: LineItemDraft[]; quotedPrice: number | null } {
  const roundedPrice = roundToCent(price);
  const newLines = lines.map((line, i) =>
    i === index ? { ...line, customerPrice: roundedPrice } : line,
  );
  const sum = roundToCent(newLines.reduce((total, line) => total + line.customerPrice, 0));
  const roundedBid = roundToCent(calculatedBid);
  return { lines: newLines, quotedPrice: sum === roundedBid ? null : sum };
}

/** The "+ Break it down" category shape — structurally identical to
 *  `EstimateDraft["otherJobCostsBreakdown"]` (kept local rather than
 *  `NonNullable<...>`-derived so this module reads standalone). */
export interface OtherJobCostsBreakdown {
  materials: number;
  rentals: number;
  subcontractors: number;
  otherDirect: number;
}

/** Sums the four breakdown categories, cent-rounded — the value that must
 *  equal `jobSpecificCosts` to the cent (validate.ts's superRefine
 *  enforces this server-side; the UI computes the same sum live so the two
 *  can never silently diverge). */
export function breakdownSum(b: OtherJobCostsBreakdown): number {
  return roundToCent(b.materials + b.rentals + b.subcontractors + b.otherDirect);
}

/**
 * Resets every scope line's price to an even split of `calculatedBid`
 * (spec §3 Step 4 "Line prices start as an even split of the total in
 * cents"), clearing any prior override — W calls this whenever
 * hours/dumps/costs/markup/scope change, so a recomputed bid doesn't leave
 * stale per-line prices (or a stale reason) behind. `pricesTouched` goes
 * back to false and `quotedPrice`/the reason are cleared, matching a fresh
 * "no override" state. Zero scope lines is a no-op on `scopeLines` itself
 * (splitEvenCents(_, 0) => []) — the review step's synthetic display line
 * is never part of this state (see wizardStateToEstimateDraft).
 */
export function resetLinePrices(state: WizardState, calculatedBid: number): WizardState {
  const totalCents = Math.round(roundToCent(calculatedBid) * 100);
  const splitCents = splitEvenCents(totalCents, state.scopeLines.length);
  const scopeLines = state.scopeLines.map((line, i) => ({
    ...line,
    customerPrice: (splitCents[i] ?? 0) / 100,
  }));
  return {
    ...state,
    scopeLines,
    pricesTouched: false,
    quotedPrice: null,
    quoteReasonChip: null,
    quoteReasonText: "",
  };
}

// ---------------------------------------------------------------
// deriveEconomics — the six economics inputs (spec §4 "Economics").
// ---------------------------------------------------------------

/** The six `EstimateDraft` economics fields that were REMOVED as client
 *  inputs by this redesign (types.ts) and are now derived here instead —
 *  same field names, so map.ts's existing `computeEstimateEconomics` call
 *  sites need no renaming. */
export interface DerivedEconomicsInputs {
  materialsCost: number;
  rentalsCost: number;
  subcontractorsCost: number;
  otherDirectCost: number;
  expectedDumpCost: number;
  expectedProcessingCost: number;
}

/**
 * Derives the six real-cost economics inputs `computeEstimateEconomics`
 * needs (web/src/lib/profitability/estimateEconomics.ts), replacing what
 * used to be six separate estimator-typed fields:
 *   - No breakdown: the whole `jobSpecificCosts` lump lands in
 *     `otherDirectCost`; materials/rentals/subcontractors are 0 (there's
 *     no finer categorization to derive them from).
 *   - Breakdown present: the four categories map straight across.
 *   - `expectedDumpCost` = `dumpCount * dumpCostPerLoad` (defaults to 65 —
 *     RatesConfig.estimatedDumpCostPerLoad's seeded value — callers should
 *     pass the live rate rather than relying on this default in
 *     production).
 *   - `expectedProcessingCost` = the engine's own `ccFee` — the priced and
 *     actual card-processing rate are currently the same 3.5% (CLAUDE.md's
 *     Pricing Benchmarks), so the engine's own output is the best estimate
 *     of the real cost.
 */
export function deriveEconomics(
  draft: EstimateDraft,
  outputs: EstimateOutputs,
  dumpCostPerLoad = 65,
): DerivedEconomicsInputs {
  const breakdown = draft.otherJobCostsBreakdown;
  return {
    materialsCost: breakdown ? breakdown.materials : 0,
    rentalsCost: breakdown ? breakdown.rentals : 0,
    subcontractorsCost: breakdown ? breakdown.subcontractors : 0,
    otherDirectCost: breakdown ? breakdown.otherDirect : draft.jobSpecificCosts,
    expectedDumpCost: roundToCent(draft.dumpCount * dumpCostPerLoad),
    expectedProcessingCost: outputs.ccFee,
  };
}

// ---------------------------------------------------------------
// initialWizardState / parseWizardState — construction and safe resume.
// ---------------------------------------------------------------

const MARKUP_CHIP_VALUES: readonly string[] = ["20", "25", "30", "35"];

function markupChipForPct(pct: number): MarkupChip {
  const asString = String(pct);
  return MARKUP_CHIP_VALUES.includes(asString) ? (asString as MarkupChip) : "other";
}

/** Builds a fresh Step-1 wizard state. `defaults.estimateDate` is today's
 *  date (server-computed, Denver-local — this module doesn't know "today"
 *  itself, deliberately, to stay a pure function of its inputs) and
 *  `defaults.markupPct` is the live `pricing_variables.default_markup_pct`. */
export function initialWizardState(defaults: { estimateDate: string; markupPct: number }): WizardState {
  return {
    schemaVersion: 1,
    jobName: "",
    jobAddress: "",
    city: "",
    jobType: null,
    scopeLines: [],
    estimateDate: defaults.estimateDate,
    requestedStartDate: null,
    jobDetails: "",
    clientName: "",
    clientType: null,
    clientBusinessName: "",
    clientPhone: "",
    clientEmail: "",
    totalJobHoursRaw: "",
    dumpCountRaw: "",
    otherJobCostsRaw: "",
    breakdownOpen: false,
    breakdown: {
      materialsRaw: "",
      rentalsRaw: "",
      subcontractorsRaw: "",
      otherDirectRaw: "",
    },
    markupPct: defaults.markupPct,
    markupChip: markupChipForPct(defaults.markupPct),
    pricesTouched: false,
    quotedPrice: null,
    quoteReasonChip: null,
    quoteReasonText: "",
    isPathB: false,
    ghlIdentity: null,
  };
}

// z.number() only (never coerce) per the global constraint — this schema
// exists purely to give parseWizardState a tolerant, type-safe parse of
// whatever JSON a browser's localStorage/estimate_drafts round trip hands
// back; it deliberately does NOT re-run validate.ts's business rules
// (currency-in-text, breakdown-sum reconciliation) — a stored draft that
// once passed those rules doesn't need to re-prove it just to resume, and
// this module has no dependency on validate.ts by design.
const wizardLineItemSchema = z.object({
  scopeLibraryId: z.string().nullish(),
  name: z.string(),
  description: z.string().optional(),
  customerPrice: z.number(),
  isCustom: z.boolean(),
  sortOrder: z.number().optional(),
});

/**
 * W fix round 3 — `WizardState.ghlIdentity`'s tolerant sub-parse. Unlike
 * every other field on `wizardStateSchema` (where one malformed field
 * fails the WHOLE parse via `safeParse`, correctly — a garbled draft
 * should fail closed), this field is deliberately looser: per the
 * controller's ruling, a non-string/missing `ghlOpportunityId` collapses
 * the WHOLE sub-object to `null` rather than rejecting the entire
 * `WizardState`, and an absent key parses to `null` too (via
 * `.default(null)` below, which substitutes before this preprocess ever
 * runs). This is the one deliberately-tolerant corner of an otherwise
 * strict schema: a stale/malformed GHL identity on an otherwise-valid
 * draft should degrade to "no link to restore," not nuke the estimator's
 * whole draft. `z.preprocess` sanitizes to `null`/a clean shape BEFORE
 * validation — it never throws, matching the ruling's "never throws".
 */
const wizardGhlIdentitySchema = z
  .preprocess((raw) => {
    if (raw === null || raw === undefined) return null;
    if (typeof raw !== "object") return null;
    const obj = raw as Record<string, unknown>;
    if (typeof obj.ghlOpportunityId !== "string") return null;
    const contactId = obj.ghlContactId;
    return {
      ghlOpportunityId: obj.ghlOpportunityId,
      ghlContactId: typeof contactId === "string" || contactId === null ? contactId : undefined,
    };
  }, z.union([
    z.null(),
    z.object({
      ghlContactId: z.string().nullable().optional(),
      ghlOpportunityId: z.string(),
    }),
  ]))
  .default(null);

const wizardStateSchema = z.object({
  schemaVersion: z.literal(1),
  jobName: z.string(),
  jobAddress: z.string(),
  city: z.string(),
  jobType: z.enum(["Residential", "Commercial"]).nullable(),
  scopeLines: z.array(wizardLineItemSchema),
  estimateDate: z.string(),
  requestedStartDate: z.string().nullable(),
  jobDetails: z.string(),
  clientName: z.string(),
  clientType: z.enum(["Contractor", "Homeowner"]).nullable(),
  clientBusinessName: z.string(),
  clientPhone: z.string(),
  clientEmail: z.string(),
  totalJobHoursRaw: z.string(),
  dumpCountRaw: z.string(),
  otherJobCostsRaw: z.string(),
  breakdownOpen: z.boolean(),
  breakdown: z.object({
    materialsRaw: z.string(),
    rentalsRaw: z.string(),
    subcontractorsRaw: z.string(),
    otherDirectRaw: z.string(),
  }),
  markupPct: z.number(),
  markupChip: z.enum(["20", "25", "30", "35", "other"]),
  pricesTouched: z.boolean(),
  quotedPrice: z.number().nullable(),
  quoteReasonChip: z.string().nullable(),
  quoteReasonText: z.string(),
  isPathB: z.boolean(),
  ghlIdentity: wizardGhlIdentitySchema,
});

/**
 * Tolerant parse of an unknown value (typically `JSON.parse` of a
 * localStorage blob or an `estimate_drafts.payload` jsonb column) into a
 * `WizardState`, or `null` on anything that doesn't match — used when
 * resuming a draft, where a corrupted/outdated blob must fail safe (start
 * a fresh wizard) rather than throw or hand the UI a malformed state.
 */
export function parseWizardState(input: unknown): WizardState | null {
  const result = wizardStateSchema.safeParse(input);
  return result.success ? (result.data as WizardState) : null;
}

// ---------------------------------------------------------------
// wizardStateToEstimateDraft / wizardStateFromEstimateDetail — the two
// conversions at the wizard's boundary with the existing estimates data
// layer (types.ts / repo.ts's create path).
// ---------------------------------------------------------------

/** `""` reads as "not provided" for every optional free-text
 *  EstimateDraft field the wizard binds to a plain (non-nullable) string —
 *  jobName/clientName are required and validated by stepIsComplete before
 *  submission ever happens, so they're passed through as-is. */
function blankToNull(value: string): string | null {
  return value.trim() === "" ? null : value;
}

/**
 * Converts the wizard's form state into the `EstimateDraft` shape
 * `validateEstimateDraft`/`mapDraftToEstimatePayload` (repo.ts's create
 * path, L3) consume. Per the controller's ruling (spec §3 Step 4 "Zero
 * scope lines"): an empty `scopeLines` produces `lineItems: []` — NO
 * synthetic "Demolition services" row is ever stored; that fallback is a
 * CUSTOMER-DOCUMENT rendering concern only (lane G's estimateDoc.ts), not
 * a data-layer one.
 *
 * `clientBusinessName` (fix round 1, review-caught): `WizardState` keeps
 * this field populated even when `clientType` isn't Contractor (spec §3
 * Step 2 — "shown only for Contractor," but W must not CLEAR it on a
 * Homeowner toggle, so re-toggling back to Contractor doesn't lose what
 * was typed). Persisting it unconditionally would leak a business name
 * typed under Contractor onto a Homeowner estimate's customer document
 * after a type flip. The guard lives HERE, at the conversion boundary,
 * not in `WizardState`: only a Contractor draft ever carries a business
 * name into `EstimateDraft`/the DB.
 */
export function wizardStateToEstimateDraft(state: WizardState): EstimateDraft {
  const breakdown: OtherJobCostsBreakdown | null = state.breakdownOpen
    ? {
        materials: parseNonNegativeDecimal(state.breakdown.materialsRaw),
        rentals: parseNonNegativeDecimal(state.breakdown.rentalsRaw),
        subcontractors: parseNonNegativeDecimal(state.breakdown.subcontractorsRaw),
        otherDirect: parseNonNegativeDecimal(state.breakdown.otherDirectRaw),
      }
    : null;

  const jobSpecificCosts = breakdown
    ? breakdownSum(breakdown)
    : roundToCent(parseNonNegativeDecimal(state.otherJobCostsRaw));

  const quoteOverrideReason =
    state.quotedPrice === null
      ? null
      : state.quoteReasonChip === "Other…"
        ? state.quoteReasonText
        : state.quoteReasonChip;

  return {
    jobName: state.jobName,
    clientName: state.clientName,
    clientType: state.clientType,
    clientEmail: blankToNull(state.clientEmail),
    clientPhone: blankToNull(state.clientPhone),
    jobAddress: blankToNull(state.jobAddress),
    city: blankToNull(state.city),
    jobType: state.jobType,
    estimateDate: state.estimateDate,
    jobDetails: blankToNull(state.jobDetails),
    clientBusinessName: state.clientType === "Contractor" ? blankToNull(state.clientBusinessName) : null,
    requestedStartDate: state.requestedStartDate,
    laborMethod: "total_hours",
    totalJobHours: parseNonNegativeDecimal(state.totalJobHoursRaw),
    daysAtJob: null,
    numEmployees: null,
    dumpCount: parseNonNegativeDecimal(state.dumpCountRaw),
    jobSpecificCosts,
    markupPct: state.markupPct,
    otherJobCostsBreakdown: breakdown,
    quotedPrice: state.quotedPrice,
    quoteOverrideReason,
    isPathB: state.isPathB,
    lineItems: state.scopeLines.map((line, index) => ({ ...line, sortOrder: index })),
  };
}

/** Reverse-maps a stored `quote_override_reason` string onto the wizard's
 *  fixed chip set (final fix wave, Session 20, 2026-09-08, final-review.md
 *  Important #2): an exact match to one of the three named chips seeds
 *  that chip (free text stays blank — `wizardStateToEstimateDraft` derives
 *  the reason FROM the chip, so no text is needed); anything else
 *  (including a reason the estimator typed as free text originally) seeds
 *  "Other…" with the full text preserved. `null` seeds no chip at all —
 *  the estimator must pick one before Review will accept it, same as any
 *  other estimate whose quotedPrice is non-null with no reason on file. */
function reasonChipFromStoredText(reason: string | null): { chip: string | null; text: string } {
  if (reason === null) return { chip: null, text: "" };
  const namedChips = QUOTE_REASON_CHIPS.filter((chip) => chip !== "Other…");
  return (namedChips as readonly string[]).includes(reason)
    ? { chip: reason, text: "" }
    : { chip: "Other…", text: reason };
}

/**
 * Seeds a wizard state from an existing estimate (the "revise" flow,
 * W4).
 *
 * Final fix wave (Session 20, 2026-09-08, final-review.md Important #2,
 * ruling): a parent version whose lines carry a real allocation (ANY
 * line's `customer_price !== 0` — every itemized-mode row under the
 * redesign's customer-line model) has that allocation CARRIED into the
 * revise, not silently re-split even — the estimator revising to move one
 * line by $200 should not have to re-enter every line. `pricesTouched` is
 * seeded `true` in that case (so `reconcileUntouchedPrices`'s mount/Review
 * no-op-when-touched rule protects the carried lines from being reset by
 * a recomputed bid — see reconcilePrices.ts's header comment), and
 * `quotedPrice` is seeded to the parent's cent-exact line sum UNLESS that
 * sum already equals the parent's `total_bid` (no real override to carry
 * — `applyLineEdit`'s own null-when-matching convention). The reason chip
 * is seeded from `quote_override_reason` only when `quotedPrice` is
 * non-null — an unpriced/matching-sum parent carries no reason, matching
 * a fresh estimate. Any live edit on the Financial step still resets to
 * an even split via `wizardReducer.ts`'s PATCH (unchanged, create-flow
 * rule) — carrying survives ONLY while the bid is unchanged.
 *
 * A parent with all-zero lines (or no lines — quick mode) is UNCHANGED:
 * `pricesTouched: false`, `quotedPrice: null` — the estimator re-confirms
 * pricing on Step 4 same as a fresh estimate, exactly as before this fix.
 *
 * `breakdownOpen` (fix round 1, review-caught): NOT simply
 * `financialDetails !== null`. Every estimate `deriveEconomics()` created
 * with no real breakdown (the overwhelming common case — a lump-only
 * entry) still gets an `estimate_financial_details` row, with materials/
 * rentals/subcontractors all 0 and the whole lump folded into
 * `other_direct_cost` — so `financialDetails !== null` was true for
 * nearly every estimate, reopening the "+ Break it down" disclosure on
 * every revise with the lump sitting under "Other direct" (spec §3 Step 3:
 * the breakdown is collapsed by default). The real signal is whether the
 * three real categories (materials/rentals/subcontractors) actually carry
 * anything: `breakdownOpen` is true only when their sum is > 0. When
 * false (financialDetails is null, OR present but fully folded),
 * `otherJobCostsRaw` still carries the parent's `job_specific_costs`
 * lump — nothing is lost — and `breakdown` itself resets to all "0"s
 * (the same collapsed-state convention `initialWizardState` renders as
 * blank/zero), rather than reusing `resolveReviseCostDefaults`'s
 * legacy-fold-into-otherDirect behavior, which existed for a UI that
 * always showed the breakdown fields and is no longer the right default
 * once the disclosure can stay closed.
 */
export function wizardStateFromEstimateDetail(detail: EstimateDetail): WizardState {
  const { estimate, lineItems, financialDetails } = detail;

  const scopeLines: LineItemDraft[] = lineItems
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((row) => ({
      scopeLibraryId: row.scope_library_id,
      name: row.name,
      description: row.description,
      customerPrice: row.customer_price,
      isCustom: row.is_custom,
      sortOrder: row.sort_order,
    }));

  const breakdownIsMeaningful =
    financialDetails !== null &&
    financialDetails.materials_cost + financialDetails.rentals_cost + financialDetails.subcontractors_cost > 0;

  const breakdown: WizardBreakdownRaw = breakdownIsMeaningful
    ? resolveReviseCostDefaults(estimate.job_specific_costs, financialDetails)
    : { materialsRaw: "0", rentalsRaw: "0", subcontractorsRaw: "0", otherDirectRaw: "0" };

  // Final fix wave (Session 20, 2026-09-08, final-review.md Important #2,
  // ruling) — carry the parent's line allocation. See this function's
  // header comment for the full rule; `calculatedBid` here is the
  // parent's OWN stored `total_bid`, not a freshly recomputed one — "the
  // same way the wizard would" means using the number the parent estimate
  // already carries, since `wizardStateFromEstimateDetail` is pure and has
  // no rates to recompute with (the wizard's own resume-time reconciler,
  // reconcilePrices.ts, is what reconciles against a FRESH bid, and only
  // when `pricesTouched` is false — deliberately skipped once carried).
  const parentHasPricedLines = scopeLines.some((line) => line.customerPrice !== 0);
  const parentLineSum = roundToCent(
    scopeLines.reduce((total, line) => total + line.customerPrice, 0),
  );
  const parentCalculatedBid = roundToCent(estimate.total_bid);
  const seededQuotedPrice = parentHasPricedLines
    ? parentLineSum !== parentCalculatedBid
      ? parentLineSum
      : null
    : null;
  const seededReason =
    seededQuotedPrice !== null
      ? reasonChipFromStoredText(estimate.quote_override_reason)
      : { chip: null, text: "" };

  return {
    schemaVersion: 1,
    jobName: estimate.job_name ?? "",
    jobAddress: estimate.job_address ?? "",
    city: estimate.city ?? "",
    jobType: estimate.job_type,
    scopeLines,
    estimateDate: estimate.estimate_date,
    requestedStartDate: estimate.requested_start_date,
    jobDetails: estimate.job_details ?? "",
    clientName: estimate.client_name ?? "",
    clientType: estimate.client_type,
    clientBusinessName: estimate.client_business_name ?? "",
    clientPhone: estimate.client_phone ?? "",
    clientEmail: estimate.client_email ?? "",
    // A days_employees-labor-method parent (1 of 321 real estimates) has
    // no total_job_hours at all — this deliberately seeds a BLANK, not a
    // "0", so stepIsComplete correctly reads Step 3 as incomplete rather
    // than silently accepting a fabricated 0-hour job; the estimator must
    // enter real hours to proceed (the redesign has no days_employees
    // labor method of its own — spec §3 Step 3 "removed from the UI").
    totalJobHoursRaw: estimate.total_job_hours !== null ? String(estimate.total_job_hours) : "",
    dumpCountRaw: String(estimate.dump_count),
    otherJobCostsRaw: String(estimate.job_specific_costs),
    breakdownOpen: breakdownIsMeaningful,
    breakdown,
    markupPct: estimate.markup_pct,
    markupChip: markupChipForPct(estimate.markup_pct),
    pricesTouched: parentHasPricedLines,
    quotedPrice: seededQuotedPrice,
    quoteReasonChip: seededReason.chip,
    quoteReasonText: seededReason.text,
    isPathB: estimate.is_path_b,
  };
}
