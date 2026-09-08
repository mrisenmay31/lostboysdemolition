import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { loadRatesConfig } from "@/lib/rates";
import { computeEstimate, type EstimateInputs } from "@/lib/pricing";
import { validateEstimateDraft, validatePlannedProfitPctBounds, validateQuoteOverride } from "./validate";
import { mapDraftToEstimatePayload, type VersionInfo } from "./map";
import { NEWER_VERSION_EXISTS_MESSAGE, isUniqueViolationError } from "./errors";
import { sanitizeSearchTerm } from "./search";
import type {
  EstimateAcceptanceStateRow,
  EstimateActor,
  EstimateDetail,
  EstimateDraft,
  EstimateFinancialDetailsRow,
  EstimateIdentityLinkRow,
  EstimateLineItemRow,
  EstimateMutationAuditRow,
  EstimatePresentationRow,
  EstimateRow,
  EstimateStatus,
  EstimateSummary,
  GhlPushStateRow,
} from "./types";

/**
 * Thrown by createEstimate/createNewVersion/updateQuote when the app-layer
 * validation (zod draft schema, itemized reconciliation, override-reason
 * rule) rejects the input BEFORE it ever reaches Postgres. Carries the full
 * list of field-level messages so actions.ts can surface them without
 * re-parsing an Error's `.message` string.
 */
export class EstimateValidationError extends Error {
  errors: string[];

  constructor(errors: string[]) {
    super(errors.join("; "));
    this.name = "EstimateValidationError";
    this.errors = errors;
  }
}

export interface ListEstimatesOptions {
  q?: string;
  includeSuperseded?: boolean;
  limit?: number;
  /** estimate redesign, Session 18, 2026-09-08: exact-match status filter
   *  for the list page's status chips. When set, this REPLACES (rather
   *  than composes with) the default superseded-exclusion below — an
   *  explicit status filter is strictly more specific than the generic
   *  default, and composing the two would make `status: "superseded"`
   *  impossible to request (its own `.eq` would fight the default
   *  `.neq("status","superseded")`). `includeSuperseded` is ignored
   *  whenever `status` is set. */
  status?: EstimateStatus;
}

// ---------------------------------------------------------------
// Numeric coercion
// ---------------------------------------------------------------
// Postgres `numeric(*,*)` columns come back over the wire as JSON STRINGS,
// not numbers — verified directly against the live 1414 test chain (e.g.
// total_bid arrives as the string "1022.06", not the number 1022.06). This
// is the exact gotcha @/lib/rates already documents and guards against for
// pricing_variables ("Supabase may return `numeric` columns as strings —
// coerce explicitly"). estimates/estimate_line_items/
// estimate_mutations_audit all use `numeric` for every dollar/quantity
// column, so every row that crosses this file's boundary (RPC returns AND
// plain selects) is normalized here — EstimateRow/EstimateSummary/etc.'s
// `number` typing is only true at runtime because of this step. Skipping
// it would hand Task 11/11b UI code values that silently string-concatenate
// instead of adding.
function toNum(value: unknown): number {
  return typeof value === "number" ? value : Number(value);
}

function toNullableNum(value: unknown): number | null {
  return value === null || value === undefined ? null : toNum(value);
}

function normalizeEstimateRow(raw: Record<string, unknown>): EstimateRow {
  return {
    ...(raw as unknown as EstimateRow),
    total_job_hours: toNullableNum(raw.total_job_hours),
    days_at_job: toNullableNum(raw.days_at_job),
    num_employees: toNullableNum(raw.num_employees),
    dump_count: toNum(raw.dump_count),
    job_specific_costs: toNum(raw.job_specific_costs),
    markup_pct: toNum(raw.markup_pct),
    labor_rate: toNum(raw.labor_rate),
    overhead_rate: toNum(raw.overhead_rate),
    dump_rate: toNum(raw.dump_rate),
    cc_fee_rate: toNum(raw.cc_fee_rate),
    labor_cost: toNum(raw.labor_cost),
    dump_fees: toNum(raw.dump_fees),
    total_direct: toNum(raw.total_direct),
    overhead: toNum(raw.overhead),
    profit: toNum(raw.profit),
    cc_fee: toNum(raw.cc_fee),
    total_bid: toNum(raw.total_bid),
    true_margin_pct: toNum(raw.true_margin_pct),
    quoted_price: toNullableNum(raw.quoted_price),
  };
}

function normalizeEstimateSummary(raw: Record<string, unknown>): EstimateSummary {
  return {
    ...(raw as unknown as EstimateSummary),
    total_bid: toNum(raw.total_bid),
    quoted_price: toNullableNum(raw.quoted_price),
  };
}

function normalizeLineItemRow(raw: Record<string, unknown>): EstimateLineItemRow {
  return {
    ...(raw as unknown as EstimateLineItemRow),
    labor_hours: toNum(raw.labor_hours),
    dump_count: toNum(raw.dump_count),
    materials_cost: toNum(raw.materials_cost),
    // estimate redesign, Session 18, 2026-09-08, spec §4 "Line items
    // become customer lines": customer_price is a numeric(12,2) column,
    // same string-over-the-wire gotcha as every other money column this
    // module normalizes — see this file's module doc comment.
    customer_price: toNum(raw.customer_price),
  };
}

function normalizeAuditRow(raw: Record<string, unknown>): EstimateMutationAuditRow {
  return {
    ...(raw as unknown as EstimateMutationAuditRow),
    old_quoted_price: toNullableNum(raw.old_quoted_price),
    new_quoted_price: toNullableNum(raw.new_quoted_price),
  };
}

/** Same numeric(*, *)-comes-back-as-a-string normalization as the row
 *  types above, for estimate_financial_details' 15 money/pct/hours
 *  columns. */
function normalizeFinancialDetailsRow(raw: Record<string, unknown>): EstimateFinancialDetailsRow {
  return {
    ...(raw as unknown as EstimateFinancialDetailsRow),
    productive_hours: toNum(raw.productive_hours),
    operational_labor_cost: toNum(raw.operational_labor_cost),
    materials_cost: toNum(raw.materials_cost),
    rentals_cost: toNum(raw.rentals_cost),
    expected_dump_cost: toNum(raw.expected_dump_cost),
    subcontractors_cost: toNum(raw.subcontractors_cost),
    other_direct_cost: toNum(raw.other_direct_cost),
    allocated_overhead: toNum(raw.allocated_overhead),
    expected_processing_cost: toNum(raw.expected_processing_cost),
    risk_pricing_allowance: toNum(raw.risk_pricing_allowance),
    markup_amount: toNum(raw.markup_amount),
    processing_pricing_allowance: toNum(raw.processing_pricing_allowance),
    discount_amount: toNum(raw.discount_amount),
    customer_price: toNum(raw.customer_price),
    planned_economic_profit: toNum(raw.planned_economic_profit),
    planned_profit_pct: toNum(raw.planned_profit_pct),
  };
}

function normalizeAcceptanceStateRow(raw: Record<string, unknown>): EstimateAcceptanceStateRow {
  return {
    ...(raw as unknown as EstimateAcceptanceStateRow),
    accepted_price: toNullableNum(raw.accepted_price),
  };
}

/** Builds the pricing engine's input shape from a validated draft. Pure,
 *  but not exported — it's an implementation detail of the two create
 *  pipelines below, not a public interface downstream tasks need. */
function buildEstimateInputs(draft: EstimateDraft): EstimateInputs {
  if (draft.laborMethod === "total_hours") {
    return {
      laborMethod: "total_hours",
      totalJobHours: draft.totalJobHours ?? undefined,
      dumpCount: draft.dumpCount,
      jobSpecificCosts: draft.jobSpecificCosts,
      markupPct: draft.markupPct,
    };
  }
  return {
    laborMethod: "days_employees",
    daysAtJob: draft.daysAtJob ?? undefined,
    numEmployees: draft.numEmployees ?? undefined,
    dumpCount: draft.dumpCount,
    jobSpecificCosts: draft.jobSpecificCosts,
    markupPct: draft.markupPct,
  };
}

/**
 * Friendly message shown when create_estimate_with_items_v2's line-sum
 * guard (supabase/migrations/20260903120000_estimate_redesign_schema.sql,
 * section 3b) rejects a create — see computeAndCreate's app-side
 * assertion below, which runs BEFORE this RPC on every call and is meant
 * to make this branch unreachable in practice. The RPC's own guard is the
 * backstop for whatever path might bypass the app-side check. The raise
 * text substring this matches ("must sum to the quoted price") is a
 * cross-lane API — do not reword either side without updating the other
 * in the same change (brief-common.md "Global constraints").
 */
export const LINE_SUM_MISMATCH_MESSAGE =
  "The line item prices don't add up to the quoted price. Adjust the line prices or the quoted price so they match.";

/** Shared pipeline tail for both create paths: compute -> override-reason
 *  check -> map -> RPC. `versionInfo` absent means a version-1 create. */
async function computeAndCreate(
  draft: EstimateDraft,
  user: EstimateActor,
  versionInfo?: VersionInfo,
): Promise<EstimateRow> {
  const ratesConfig = await loadRatesConfig();
  const inputs = buildEstimateInputs(draft);
  const outputs = computeEstimate(inputs, ratesConfig.rates);

  const quoteCheck = validateQuoteOverride(
    draft.quotedPrice ?? null,
    outputs.totalBid,
    draft.quoteOverrideReason ?? null,
  );
  if (!quoteCheck.ok) {
    throw new EstimateValidationError([quoteCheck.error ?? "quote_override_reason is required"]);
  }

  const { estimate, lineItems, financialDetails } = mapDraftToEstimatePayload(
    draft,
    outputs,
    ratesConfig,
    user,
    versionInfo,
  );

  // estimate redesign, Session 18, 2026-09-08, spec §3 "Line items become
  // customer lines" / §4: the app-side half of the line-sum guard — the
  // customer-visible line prices must sum to the quoted price (or, absent
  // an override, the calculated total_bid) to the cent, BEFORE the RPC
  // ever runs. `create_estimate_with_items_v2`'s own guard (see
  // LINE_SUM_MISMATCH_MESSAGE's doc comment) is the backstop, not the
  // primary check — this app-side assertion is what turns a mismatch into
  // a friendly EstimateValidationError instead of a raw Postgres raise
  // reaching the estimator. Zero line items (a Path B / no-lines estimate)
  // has nothing to reconcile against, matching the RPC's own zero-lines
  // exemption verbatim.
  if (lineItems.length > 0) {
    const expectedPrice =
      typeof estimate.quoted_price === "number" ? estimate.quoted_price : outputs.totalBid;
    const lineSum = lineItems.reduce(
      (sum, item) => sum + (typeof item.customer_price === "number" ? item.customer_price : 0),
      0,
    );
    if (Math.abs(lineSum - expectedPrice) > 0.01) {
      throw new EstimateValidationError([LINE_SUM_MISMATCH_MESSAGE]);
    }
  }

  // Review handoff #2 (Phase 1 plan, Session 2 lane 2d): reject an
  // out-of-storable-range planned_profit_pct BEFORE the RPC call, rather
  // than let Postgres's raw "numeric field overflow" surface.
  const pctCheck = validatePlannedProfitPctBounds(financialDetails.planned_profit_pct as number);
  if (!pctCheck.ok) {
    throw new EstimateValidationError([pctCheck.error ?? "planned profit % is out of range"]);
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("create_estimate_with_items_v2", {
    p_estimate: estimate,
    p_line_items: lineItems,
    p_financial_details: financialDetails,
  });

  if (error) {
    // Binding carry (Task 8 review, Task 11b brief item 3): a v2+ create
    // races on the DB's (estimate_number, version) uniqueness whenever
    // two estimators revise the same parent at nearly the same time —
    // the loser hits a unique_violation and, unhandled, would surface
    // Postgres's raw constraint-violation string. versionInfo is only
    // set on the createNewVersion path (never version-1 creates, which
    // mint a fresh number via nextval and can't collide this way), so
    // gating on its presence keeps this narrow to the actual race.
    if (versionInfo && isUniqueViolationError(error)) {
      throw new EstimateValidationError([NEWER_VERSION_EXISTS_MESSAGE]);
    }
    // Backstop for the app-side assertion above — see
    // LINE_SUM_MISMATCH_MESSAGE's doc comment. Matched the same way the
    // unique-violation branch above matches its own raise text, by
    // substring rather than SQLSTATE, since this is a plain `raise
    // exception` (procedural), not a constraint violation with its own
    // error code.
    if (error.message.includes("must sum to the quoted price")) {
      throw new EstimateValidationError([LINE_SUM_MISMATCH_MESSAGE]);
    }
    throw new Error(`create_estimate_with_items_v2 failed: ${error.message}`);
  }

  return normalizeEstimateRow(data as Record<string, unknown>);
}

/**
 * Creates a version-1 estimate: loadRatesConfig() -> validate(draft) ->
 * build EstimateInputs -> computeEstimate(inputs, rates) -> map to payload
 * -> rpc('create_estimate_with_items'). Returns the created row.
 *
 * `draftInput` is `unknown` deliberately — this IS the trust boundary
 * where zod validation happens (validateEstimateDraft), whether the caller
 * is a server action fed a client object or a script.
 */
export async function createEstimate(
  draftInput: unknown,
  user: EstimateActor,
): Promise<EstimateRow> {
  const validated = validateEstimateDraft(draftInput);
  if (!validated.success) {
    throw new EstimateValidationError(validated.errors);
  }
  return computeAndCreate(validated.data, user);
}

/**
 * Creates a new version of an existing estimate chain: fetches the parent
 * row's (estimate_number, version, id), then runs the same
 * validate -> compute -> map -> rpc pipeline as createEstimate, but with
 * `versionInfo` set so map.ts takes the version>1 branch of the writer
 * contract (explicit estimate_number, version = parent+1,
 * supersedes_estimate_id = parent.id). The RPC flips the parent to
 * 'superseded' atomically in the same transaction.
 */
export async function createNewVersion(
  parentId: string,
  draftInput: unknown,
  user: EstimateActor,
): Promise<EstimateRow> {
  const validated = validateEstimateDraft(draftInput);
  if (!validated.success) {
    throw new EstimateValidationError(validated.errors);
  }

  const admin = createAdminClient();
  const { data: parent, error: parentError } = await admin
    .from("estimates")
    .select("id, estimate_number, version")
    .eq("id", parentId)
    .single();

  if (parentError || !parent) {
    throw new Error(
      `createNewVersion: parent estimate ${parentId} not found: ${parentError?.message ?? "no row"}`,
    );
  }

  const versionInfo: VersionInfo = {
    estimateNumber: Number(parent.estimate_number),
    version: Number(parent.version) + 1,
    supersedesEstimateId: parent.id as string,
  };

  return computeAndCreate(validated.data, user, versionInfo);
}

/** rpc('update_estimate_status', {p_id, p_status, p_actor, p_actor_name}) */
export async function updateStatus(
  id: string,
  status: EstimateStatus,
  user: EstimateActor,
): Promise<EstimateRow> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("update_estimate_status", {
    p_id: id,
    p_status: status,
    p_actor: user.id,
    p_actor_name: user.name,
  });

  if (error) {
    throw new Error(`update_estimate_status failed: ${error.message}`);
  }

  return normalizeEstimateRow(data as Record<string, unknown>);
}

/**
 * rpc('update_estimate_quote', ...). Checks the override-reason rule
 * app-side first (fetching the row's current total_bid) for a friendly
 * error message; the RPC's own CHECK-constraint-backed raise is the
 * backstop if this app-side check is ever bypassed.
 */
export async function updateQuote(
  id: string,
  quotedPrice: number | null,
  reason: string | null,
  user: EstimateActor,
): Promise<EstimateRow> {
  const admin = createAdminClient();

  const { data: existing, error: fetchError } = await admin
    .from("estimates")
    .select("total_bid, estimate_number")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    throw new Error(
      `updateQuote: estimate ${id} not found: ${fetchError?.message ?? "no row"}`,
    );
  }

  // Final fix wave (Session 20, 2026-09-08, final-review.md Important #1):
  // once ANY line on this version carries a non-zero customer_price (every
  // itemized-mode row created under the redesign's customer-line model —
  // spec §4), an override here would desync the customer-facing document
  // from the price the estimate claims: CustomerDocument.tsx and
  // estimateDoc.ts's buildItems both render the STORED line prices, not
  // quoted_price, so opportunity value/GHL doc total/Scope Notes would
  // each show a different number than this RPC just set. A later
  // correction to line prices is a new version (Revise), never a quote
  // override on this one. Lineless (quick-mode) and legacy all-zero rows
  // are unaffected — the override still means what it always did there.
  // The detail page (estimates/[id]/page.tsx) hides the panel for the
  // same condition; this is the server-side backstop for any caller that
  // bypasses that UI (a stale tab, a direct action call).
  const { data: lineItemsForGuard, error: lineItemsGuardError } = await admin
    .from("estimate_line_items")
    .select("customer_price")
    .eq("estimate_id", id);

  if (lineItemsGuardError) {
    throw new Error(`updateQuote: line items query failed: ${lineItemsGuardError.message}`);
  }
  const hasPricedLines = (lineItemsForGuard ?? []).some(
    (li) => Number((li as { customer_price: unknown }).customer_price) !== 0,
  );
  if (hasPricedLines) {
    throw new EstimateValidationError([
      "Line prices are fixed on this version — revise to change the price",
    ]);
  }

  // Quote-drift guard (review handoff #6, Phase 1 plan Session 2 lane 2d /
  // Session 1 review finding F15): update_estimate_quote (the untouched
  // legacy RPC) has no awareness of the commercial acceptance lifecycle —
  // it would happily let quoted_price silently diverge from the
  // immutable, already-pinned estimate_acceptance_events.accepted_price
  // once this estimate's FAMILY has an active acceptance. Refuse here,
  // before ever calling the RPC, regardless of whether the caller is
  // setting or clearing the override — either direction would corrupt the
  // commercial record with no trace once accepted.
  const { data: acceptanceState, error: stateError } = await admin
    .from("estimate_acceptance_state")
    .select("accepted")
    .eq("estimate_number", Number(existing.estimate_number))
    .maybeSingle();

  if (stateError) {
    throw new Error(`updateQuote: estimate_acceptance_state check failed: ${stateError.message}`);
  }
  if (acceptanceState?.accepted) {
    throw new EstimateValidationError([
      "This estimate has an active customer acceptance — the accepted price is pinned. " +
        "Reverse the acceptance first, or use a change order once that flow exists.",
    ]);
  }

  if (quotedPrice !== null) {
    const check = validateQuoteOverride(quotedPrice, Number(existing.total_bid), reason);
    if (!check.ok) {
      throw new EstimateValidationError([check.error ?? "quote_override_reason is required"]);
    }
  }

  const { data, error } = await admin.rpc("update_estimate_quote", {
    p_id: id,
    p_quoted_price: quotedPrice,
    p_reason: reason,
    p_actor: user.id,
    p_actor_name: user.name,
  });

  if (error) {
    throw new Error(`update_estimate_quote failed: ${error.message}`);
  }

  return normalizeEstimateRow(data as Record<string, unknown>);
}

/**
 * rpc('update_estimate_job_number', ...) — the fourth write RPC (added by
 * the phase_b2_rpcs_fixups migration). Not called by any Task 8 action yet
 * (no page promotes an estimate to a job in this slice), but exposed here
 * since it's part of the repo.ts surface downstream tasks were told to
 * expect.
 */
export async function updateJobNumber(
  id: string,
  jobNumber: string | null,
  user: EstimateActor,
): Promise<EstimateRow> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("update_estimate_job_number", {
    p_id: id,
    p_job_number: jobNumber,
    p_actor: user.id,
    p_actor_name: user.name,
  });

  if (error) {
    throw new Error(`update_estimate_job_number failed: ${error.message}`);
  }

  return normalizeEstimateRow(data as Record<string, unknown>);
}

/**
 * List-view query: summary columns, newest first, optional `ilike` search
 * across job_name/client_name, superseded rows hidden unless
 * `includeSuperseded` is set.
 */
export async function listEstimates(
  options: ListEstimatesOptions = {},
): Promise<EstimateSummary[]> {
  const { q, includeSuperseded = false, limit = 50, status } = options;
  const admin = createAdminClient();

  let query = admin
    .from("estimates")
    .select(
      "id, estimate_number, version, status, job_number, job_name, client_name, total_bid, quoted_price, created_at, is_path_b",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (status) {
    query = query.eq("status", status);
  } else if (!includeSuperseded) {
    query = query.neq("status", "superseded");
  }

  const trimmed = q?.trim();
  if (trimmed) {
    // Binding carry (Task 8 review, Task 11b brief item 1): `trimmed` is
    // untrusted search-box text embedded directly into a raw PostgREST
    // `.or(...)` filter string below — sanitizeSearchTerm neutralizes
    // both the filter-syntax characters (`,`/`(`/`)`) and the SQL LIKE
    // wildcards (`%`/`_`) before it ever reaches that string. A search
    // that's ENTIRELY filter-syntax characters (e.g. "(),") sanitizes to
    // "" — skip filtering rather than sending a vacuous `ilike.%%`.
    const sanitized = sanitizeSearchTerm(trimmed);
    if (sanitized) {
      const pattern = `%${sanitized}%`;
      query = query.or(`job_name.ilike.${pattern},client_name.ilike.${pattern}`);
    }
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`listEstimates: query failed: ${error.message}`);
  }

  return (data ?? []).map((raw) => normalizeEstimateSummary(raw as Record<string, unknown>));
}

/**
 * Detail-view query: header + line items (sort_order asc) + version chain
 * (every row sharing this estimate_number, version asc) + audit trail
 * (newest first) + push state (null if never pushed). Four follow-up
 * queries run in parallel via Promise.all once the header's estimate_number
 * is known.
 */
export async function getEstimate(id: string): Promise<EstimateDetail> {
  const admin = createAdminClient();

  const { data: estimate, error: estimateError } = await admin
    .from("estimates")
    .select("*")
    .eq("id", id)
    .single();

  if (estimateError || !estimate) {
    throw new Error(`getEstimate: estimate ${id} not found: ${estimateError?.message ?? "no row"}`);
  }

  const row = normalizeEstimateRow(estimate as Record<string, unknown>);

  const [
    lineItemsResult,
    versionChainResult,
    auditResult,
    pushStateResult,
    financialDetailsResult,
    identityLinkResult,
    acceptanceStateResult,
    presentationResult,
  ] = await Promise.all([
    admin
      .from("estimate_line_items")
      .select("*")
      .eq("estimate_id", id)
      .order("sort_order", { ascending: true }),
    admin
      .from("estimates")
      .select("*")
      .eq("estimate_number", row.estimate_number)
      .order("version", { ascending: true }),
    admin
      .from("estimate_mutations_audit")
      .select("*")
      .eq("estimate_id", id)
      .order("changed_at", { ascending: false }),
    admin.from("ghl_push_state").select("*").eq("estimate_id", id).maybeSingle(),
    admin.from("estimate_financial_details").select("*").eq("estimate_id", id).maybeSingle(),
    admin
      .from("estimate_identity_links")
      .select("*")
      .eq("estimate_number", row.estimate_number)
      .maybeSingle(),
    admin
      .from("estimate_acceptance_state")
      .select("*")
      .eq("estimate_number", row.estimate_number)
      .maybeSingle(),
    admin.from("estimate_presentations").select("*").eq("estimate_id", id).maybeSingle(),
  ]);

  if (lineItemsResult.error) {
    throw new Error(`getEstimate: line items query failed: ${lineItemsResult.error.message}`);
  }
  if (versionChainResult.error) {
    throw new Error(`getEstimate: version chain query failed: ${versionChainResult.error.message}`);
  }
  if (auditResult.error) {
    throw new Error(`getEstimate: audit query failed: ${auditResult.error.message}`);
  }
  if (pushStateResult.error) {
    throw new Error(`getEstimate: push state query failed: ${pushStateResult.error.message}`);
  }
  if (financialDetailsResult.error) {
    throw new Error(`getEstimate: financial details query failed: ${financialDetailsResult.error.message}`);
  }
  if (identityLinkResult.error) {
    throw new Error(`getEstimate: identity link query failed: ${identityLinkResult.error.message}`);
  }
  if (acceptanceStateResult.error) {
    throw new Error(`getEstimate: acceptance state query failed: ${acceptanceStateResult.error.message}`);
  }
  if (presentationResult.error) {
    throw new Error(`getEstimate: presentation query failed: ${presentationResult.error.message}`);
  }

  return {
    estimate: row,
    lineItems: (lineItemsResult.data ?? []).map((raw) =>
      normalizeLineItemRow(raw as Record<string, unknown>),
    ),
    versionChain: (versionChainResult.data ?? []).map((raw) =>
      normalizeEstimateRow(raw as Record<string, unknown>),
    ),
    auditTrail: (auditResult.data ?? []).map((raw) =>
      normalizeAuditRow(raw as Record<string, unknown>),
    ),
    pushState: (pushStateResult.data ?? null) as GhlPushStateRow | null,
    financialDetails: financialDetailsResult.data
      ? normalizeFinancialDetailsRow(financialDetailsResult.data as Record<string, unknown>)
      : null,
    identityLink: (identityLinkResult.data ?? null) as EstimateIdentityLinkRow | null,
    acceptanceState: acceptanceStateResult.data
      ? normalizeAcceptanceStateRow(acceptanceStateResult.data as Record<string, unknown>)
      : null,
    presentation: (presentationResult.data ?? null) as EstimatePresentationRow | null,
  };
}
