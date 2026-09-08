// ============================================================
// Lost Boys Demolition — web app — estimates data layer types
//
// Two families of shapes on purpose:
//   - "Draft" types (camelCase) are the UI-facing input the builder (Task
//     11) collects and passes to repo.ts. map.ts (pure) is the ONLY place
//     that translates a draft into the snake_case jsonb payload the
//     create_estimate_with_items RPC expects.
//   - "Row" types (snake_case) mirror the `estimates` / `estimate_line_items`
//     / `estimate_mutations_audit` / `ghl_push_state` table columns
//     exactly, because that's what supabase-js hands back verbatim from a
//     `select("*")` or an RPC that `returns estimates` — no translation
//     layer, no drift risk from hand-maintaining a second field list.
// ============================================================

import type { LaborMethod } from "@/lib/pricing";

export type EstimateStatus =
  | "draft"
  | "sent"
  | "accepted"
  | "declined"
  | "superseded"
  | "historical";

export type ClientType = "Contractor" | "Homeowner";
export type JobType = "Residential" | "Commercial";

/** Who performed a write. With no login, `id` is always null and `name` is
 *  the picker-declared estimator (allowlist-validated in actions.ts).
 *  `id` stays in the shape because estimates.created_by / audit actor_id
 *  remain in the schema for a possible future re-auth. */
export interface EstimateActor {
  id: string | null;
  name: string;
}

// ---------------------------------------------------------------
// Draft (UI input) shapes
// ---------------------------------------------------------------

// estimate redesign, Session 18, 2026-09-08, spec §3 Step 4 / §4 "Line
// items become customer lines": a scope line no longer carries its own
// hours/dumps/materials — the estimator prices it directly. laborHours/
// dumpCount/materialsCost are REMOVED (they still exist as DB columns on
// estimate_line_items, defaulted to 0 by map.ts, but are no longer part of
// the UI-facing draft shape). `isCustom` replaces the old
// scopeLibraryId-is-null convention as an explicit flag so a custom line
// survives even if a matching scope_library row is later added.
export interface LineItemDraft {
  scopeLibraryId?: string | null;
  name: string;
  description?: string;
  /** What the customer sees for this line — always cent-valued. Line
   *  prices are edited only before the first save (estimate_line_items is
   *  immutable by trigger); a later correction is a new version. */
  customerPrice: number;
  isCustom: boolean;
  sortOrder?: number;
}

export interface EstimateDraft {
  jobNumber?: string | null;
  jobName?: string | null;
  clientName?: string | null;
  clientType?: ClientType | null;
  clientEmail?: string | null;
  clientPhone?: string | null;
  jobAddress?: string | null;
  city?: string | null;
  jobType?: JobType | null;
  estimateDate?: string | null; // ISO date (YYYY-MM-DD); DB defaults to current_date when omitted
  jobDetails?: string | null;
  // estimate redesign, Session 18, 2026-09-08, spec §4 "Two new immutable
  // estimate columns": Contractor-only business name (Step 2) and the
  // customer's requested start date (Step 1), prefilled onto the schedule
  // form by `requested_start_date` when the job is scheduled later.
  clientBusinessName: string | null;
  requestedStartDate: string | null;
  laborMethod: LaborMethod;
  totalJobHours?: number | null; // required when laborMethod === "total_hours"
  daysAtJob?: number | null; // required when laborMethod === "days_employees"
  numEmployees?: number | null; // required when laborMethod === "days_employees"
  dumpCount: number;
  /** The "Other job costs" lump (spec §3 Step 3). When
   *  `otherJobCostsBreakdown` is present, this MUST equal its four-category
   *  sum (validate.ts enforces to the cent) — the breakdown is a UI
   *  convenience over the same single number the pricing engine consumes
   *  as `jobSpecificCosts`. */
  jobSpecificCosts: number;
  markupPct: number;
  /** Optional "+ Break it down" disclosure (spec §3 Step 3). Null/absent
   *  means the estimator entered the lump directly. */
  otherJobCostsBreakdown?: {
    materials: number;
    rentals: number;
    subcontractors: number;
    otherDirect: number;
  } | null;
  // estimate redesign, Session 18, 2026-09-08, spec §4 "Economics": the six
  // economic-plan category costs that used to be client inputs here are
  // REMOVED — they are now derived server-side by wizard.ts's
  // deriveEconomics() from jobSpecificCosts/otherJobCostsBreakdown plus the
  // engine outputs (lump -> otherDirectCost; breakdown -> the four
  // categories; expectedDumpCost = dumpCount * rates config's
  // estimatedDumpCostPerLoad; expectedProcessingCost = the engine's ccFee),
  // per the controller's ruling — an estimator no longer types real-cost
  // expectations by hand. map.ts calls deriveEconomics() itself before
  // building the financialDetails payload.
  // Fix round 1 (review-caught, stale comment): under the pre-redesign
  // builder these were "almost always absent on creation" — Dane set them
  // later via updateQuote. Under THIS redesign, editing a line's price on
  // Step 4 (wizard.ts's applyLineEdit/wizardStateToEstimateDraft) sets
  // quotedPrice at CREATION time whenever the estimator adjusts a line
  // price away from the even split, which is a routine part of the first
  // save now, not a rare later correction. Still optional here because
  // map.ts's writer contract writes quoted_price/quote_override_reason on
  // every insert regardless (DB columns are nullable), and a null/absent
  // value (no override) remains the common case for an unedited estimate.
  quotedPrice?: number | null;
  quoteOverrideReason?: string | null;
  status?: EstimateStatus; // defaults to 'draft' in the RPC when omitted
  /** Path B = internal record only, no proposal doc pushed. Optional here
   *  (mirrors every other RPC-defaulted flag on this type); defaults to
   *  false in both validate.ts's zod schema and map.ts's payload builder,
   *  matching the DB column's own `not null default false`. */
  isPathB?: boolean;
  lineItems: LineItemDraft[];
}

// ---------------------------------------------------------------
// Reconciliation / validation result types (validate.ts)
// ---------------------------------------------------------------

export type ValidationResult =
  | { success: true; data: EstimateDraft }
  | { success: false; errors: string[] };

/** Result of the pure quote-override-reason check — mirrors the DB CHECK
 *  `quote_override_reason_required` and the update_estimate_quote RPC's
 *  procedural raise, so the app can surface the same rule as a friendly
 *  error before ever reaching Postgres. */
export interface QuoteOverrideCheck {
  ok: boolean;
  error?: string;
}

// ---------------------------------------------------------------
// Row (DB) shapes
// ---------------------------------------------------------------

export interface EstimateRow {
  id: string;
  estimate_number: number;
  version: number;
  supersedes_estimate_id: string | null;
  status: EstimateStatus;
  job_number: string | null;
  job_name: string | null;
  client_name: string | null;
  client_type: ClientType | null;
  client_email: string | null;
  client_phone: string | null;
  job_address: string | null;
  city: string | null;
  job_type: JobType | null;
  estimate_date: string;
  job_details: string | null;
  // estimate redesign, Session 18, 2026-09-08, spec §4 "Two new immutable
  // estimate columns" — added to the enforce_estimate_immutability watched
  // list alongside the other frozen-at-insert columns.
  client_business_name: string | null;
  requested_start_date: string | null;
  labor_method: LaborMethod;
  total_job_hours: number | null;
  days_at_job: number | null;
  num_employees: number | null;
  dump_count: number;
  job_specific_costs: number;
  markup_pct: number;
  labor_rate: number;
  overhead_rate: number;
  dump_rate: number;
  cc_fee_rate: number;
  labor_cost: number;
  dump_fees: number;
  total_direct: number;
  overhead: number;
  profit: number;
  cc_fee: number;
  total_bid: number;
  true_margin_pct: number;
  quoted_price: number | null;
  quote_override_reason: string | null;
  source: string;
  airtable_estimate_id: number | null;
  created_at: string;
  created_by: string | null;
  created_by_name: string | null;
  is_path_b: boolean;
}

export interface EstimateLineItemRow {
  id: string;
  estimate_id: string;
  scope_library_id: string | null;
  name: string;
  description: string;
  labor_hours: number;
  dump_count: number;
  materials_cost: number;
  // estimate redesign, Session 18, 2026-09-08, spec §4 "Line items become
  // customer lines" — the price the customer sees for this line, and
  // whether it was typed as a custom line (vs. picked from scope_library).
  customer_price: number;
  is_custom: boolean;
  sort_order: number;
  created_at: string;
}

/** List-view projection — the columns `listEstimates` actually selects. */
export interface EstimateSummary {
  id: string;
  estimate_number: number;
  version: number;
  status: EstimateStatus;
  job_number: string | null;
  job_name: string | null;
  client_name: string | null;
  total_bid: number;
  quoted_price: number | null;
  created_at: string;
  is_path_b: boolean;
}

export interface EstimateMutationAuditRow {
  id: number;
  estimate_id: string;
  changed_at: string;
  actor_id: string | null;
  actor_name: string | null;
  old_status: EstimateStatus | null;
  new_status: EstimateStatus | null;
  old_quoted_price: number | null;
  new_quoted_price: number | null;
  old_quote_override_reason: string | null;
  new_quote_override_reason: string | null;
  old_job_number: string | null;
  new_job_number: string | null;
}

// ---------------------------------------------------------------
// Commercial lifecycle row shapes (Phase 1, v2 Task 2 / Session 2 lane 2d).
// Mirror the four tables 20260819161000_estimate_commercial_lifecycle.sql
// creates, plus the one estimate_financial_details table Task 1's core
// schema migration creates — same "Row shapes mirror table columns
// exactly" rationale as the header comment on this file.
// ---------------------------------------------------------------

/** `estimate_financial_details` — one immutable row per estimate VERSION,
 *  written by create_estimate_with_items_v2 in the same transaction as
 *  the estimate + line items. PK is estimate_id (1:1). */
export interface EstimateFinancialDetailsRow {
  estimate_id: string;
  formula_version: string;
  productive_hours: number;
  operational_labor_cost: number;
  materials_cost: number;
  rentals_cost: number;
  expected_dump_cost: number;
  subcontractors_cost: number;
  other_direct_cost: number;
  allocated_overhead: number;
  expected_processing_cost: number;
  risk_pricing_allowance: number;
  markup_amount: number;
  processing_pricing_allowance: number;
  discount_amount: number;
  customer_price: number;
  planned_economic_profit: number;
  planned_profit_pct: number;
  created_at: string;
}

/** `estimate_identity_links` — canonical estimate-family (estimate_number)
 *  -> GHL contact/opportunity relationship. Mutable registry, not
 *  versioned history. `ghl_opportunity_id` is UNIQUE — one opportunity
 *  links to at most one active estimate family. */
export interface EstimateIdentityLinkRow {
  estimate_number: number;
  ghl_contact_id: string;
  ghl_opportunity_id: string;
  linked_by_name: string;
  actor_assurance: ActorAssurance;
  created_at: string;
  updated_at: string;
}

/** `estimate_presentations` — immutable, one row per estimate VERSION
 *  (unique on estimate_id), recording that this exact version was shown
 *  to the customer with a content hash of what was shown. */
export interface EstimatePresentationRow {
  id: string;
  estimate_id: string;
  presented_via: "ghl" | "email" | "print" | "other";
  presented_by_name: string;
  actor_assurance: ActorAssurance;
  snapshot_hash: string;
  presented_at: string;
}

export type EstimateAcceptanceAction = "accepted" | "reversed";
export type ActorAssurance = "authenticated" | "selected_identity" | "external_webhook";
export type CustomerAuthorizationMethod = "signature" | "email" | "text" | "verbal" | "other";

/** `estimate_acceptance_events` — append-only acceptance/reversal event
 *  log, never updated or deleted. `accepted_price` is pinned server-side
 *  by `record_estimate_acceptance_event` on an 'accepted' event, never
 *  trusted from the caller (deviation 12). */
export interface EstimateAcceptanceEventRow {
  id: string;
  estimate_id: string;
  action: EstimateAcceptanceAction;
  authorization_method: CustomerAuthorizationMethod | null;
  customer_contact_name: string | null;
  accepted_price: number | null;
  effective_at: string;
  recorded_by_auth_user_id: string | null;
  recorded_by_name: string;
  actor_assurance: ActorAssurance;
  note: string;
  evidence_paths: string[];
  supersedes_event_id: string | null;
  reversal_destination: "quote_sent" | "closed_lost" | null;
  created_at: string;
}

/** `estimate_acceptance_state` — mutable projection of the CURRENT
 *  acceptance state per estimate FAMILY (estimate_number), re-derived by
 *  `record_estimate_acceptance_event` on every event. Scheduling (a later
 *  task) reads only this projection, so it can never select a reversed
 *  acceptance — see `isSchedulingEligible` in commercialLifecycle.ts. */
export interface EstimateAcceptanceStateRow {
  estimate_number: number;
  current_estimate_id: string;
  accepted: boolean;
  current_acceptance_event_id: string | null;
  accepted_price: number | null;
  last_event_id: string;
  updated_at: string;
}

export interface GhlPushStateRow {
  estimate_id: string;
  ghl_contact_id: string | null;
  ghl_opportunity_id: string | null;
  ghl_estimate_id: string | null;
  ghl_estimate_number: string | null;
  fields_pushed_at: string | null;
  doc_pushed_at: string | null;
  last_error: string | null;
  attempts: number;
  updated_at: string;
}

/** getEstimate()'s full return shape: header + everything a detail page
 *  (Task 11b) needs to render in one round trip. */
export interface EstimateDetail {
  estimate: EstimateRow;
  lineItems: EstimateLineItemRow[];
  /** Every version sharing this estimate's estimate_number, ordered by
   *  version ascending — includes the row itself. */
  versionChain: EstimateRow[];
  /** Newest first. */
  auditTrail: EstimateMutationAuditRow[];
  pushState: GhlPushStateRow | null;
  /** Null only if create_estimate_with_items_v2's guaranteed 1:1 insert
   *  somehow didn't run for this row (e.g. a pre-Task-2 legacy row created
   *  via v1's create_estimate_with_items, which never writes this table). */
  financialDetails: EstimateFinancialDetailsRow | null;
  /** Null until this estimate's FAMILY (estimate_number) has been linked
   *  to a GHL contact/opportunity — see commercialLifecycle.ts's
   *  linkEstimateIdentity. */
  identityLink: EstimateIdentityLinkRow | null;
  /** Null until THIS VERSION has been presented — see
   *  commercialLifecycle.ts's presentEstimate. Unique per estimate_id
   *  (one row per version, never per family). */
  presentation: EstimatePresentationRow | null;
  /** Null until this estimate's FAMILY has at least one acceptance event.
   *  `accepted: false` after a reversal — see
   *  commercialLifecycle.ts's isSchedulingEligible. */
  acceptanceState: EstimateAcceptanceStateRow | null;
}
