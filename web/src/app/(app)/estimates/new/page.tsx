import { loadRatesConfig } from "@/lib/rates";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import { initialWizardState } from "@/lib/estimates/wizard";
import { loadPrefillFromOpportunity, type EstimatePrefill } from "@/lib/ghl/prefill";
import type { GhlFirstIdentity } from "../actions";
import { EstimateWizard } from "./EstimateWizard";
import { mergeGhlPrefillIntoState } from "./_lib/prefill";

/**
 * Server shell for the redesigned four-step estimate wizard (estimate
 * redesign, Session 18, 2026-09-08, plan Task W4). There is no login
 * (Matt's directive) — identity is the header EstimatorChip's
 * self-declared pick, re-validated server-side in actions.ts against the
 * fixed 3-person allowlist; this page itself has no gate to call. Loads
 * the live pricing_variables rate config and the active scope_library
 * rows, then hands both to `EstimateWizard`. Job-type filtering of scope
 * items happens client-side (`JobStep`/`ScopePicker`) since jobType is a
 * Step-1 field the estimator hasn't chosen yet when this page renders.
 *
 * GHL-FIRST ENTRY (kept from the pre-redesign builder, Phase 1 v2 Task 2
 * lane 2d): `?ghlOpportunityId=<id>` loads that opportunity + its contact
 * via `loadPrefillFromOpportunity` and merges the result into the
 * wizard's initial state (`mergeGhlPrefillIntoState`, `new/_lib/prefill.ts`)
 * — the estimator lands on a pre-filled Job/Client step, and saving
 * auto-links the new estimate family to that GHL identity (see
 * actions.ts's `createEstimateAction`). A failed prefill load (bad/deleted
 * opportunity id) does NOT 404 the whole page — it degrades to an
 * ordinary blank wizard, logging the failure server-side, since a
 * malformed query param should never block the estimator from creating an
 * estimate by hand instead.
 *
 * ⚠️ Accepted-risk decision carried forward unchanged from the pre-
 * redesign builder (fix round F4, that task's report): this fetch is an
 * UNGATED read of live GHL opportunity + contact data — anyone who can
 * reach this URL with a guessed/observed `ghlOpportunityId` gets a
 * pre-filled wizard with that person's contact details. This sits on top
 * of the same already-documented network-layer-open posture as the rest
 * of the no-login estimate tool (CLAUDE.md "No-login estimate tool") —
 * not a new exposure this redesign introduces, but one it does not close
 * either.
 *
 * `dynamic = "force-dynamic"`: with no cookies()/auth call on this route
 * to implicitly force dynamic rendering, Next's static optimizer would
 * otherwise prerender this page ONCE at build time — freezing
 * `loadRatesConfig()`'s rates and the scope_library list at whatever they
 * were during the last deploy, directly contradicting the documented
 * "pricing_variables is read live, never falls back" contract
 * (web/src/lib/rates.ts). Forcing dynamic rendering keeps both queries
 * running fresh on every request, as intended.
 */
export const dynamic = "force-dynamic";

/** `YYYY-MM-DD` in America/Denver — the house pattern used throughout
 *  `/jobs/**` (e.g. `jobs/[jobNumber]/costs/CostEntryForm.tsx`). */
function todayInDenver(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Denver" }).format(new Date());
}

export default async function NewEstimatePage({
  searchParams,
}: {
  searchParams: Promise<{ ghlOpportunityId?: string }>;
}) {
  const { ghlOpportunityId } = await searchParams;

  let ghlPrefill: EstimatePrefill | null = null;
  if (ghlOpportunityId) {
    try {
      ghlPrefill = await loadPrefillFromOpportunity(ghlOpportunityId);
    } catch (err) {
      console.error(`NewEstimatePage: loadPrefillFromOpportunity(${ghlOpportunityId}) failed:`, err);
    }
  }

  const ratesConfig = await loadRatesConfig();

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("scope_library")
    .select(
      "id, name, default_description, default_labor_hours, default_dump_count, default_materials_cost, job_type_applicability",
    )
    .eq("active", true)
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`NewEstimatePage: scope_library query failed: ${error.message}`);
  }

  const scopeItems: ScopeLibraryItem[] = (data ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    defaultDescription: row.default_description as string,
    defaultLaborHours: Number(row.default_labor_hours),
    defaultDumpCount: Number(row.default_dump_count),
    defaultMaterialsCost:
      row.default_materials_cost === null ? null : Number(row.default_materials_cost),
    jobTypeApplicability: (row.job_type_applicability as string[] | null) ?? [],
  }));

  const initialState = mergeGhlPrefillIntoState(
    {
      ...initialWizardState({
        estimateDate: todayInDenver(),
        markupPct: ratesConfig.defaultMarkupPct,
      }),
      // Fix round 1 (adversarial review, I3): seed real, non-null defaults
      // rather than leaving jobType/clientType null. JobStep/ClientStep's
      // SegmentedControl used to DISPLAY "Residential"/"Homeowner" as
      // pressed via a `?? default` fallback while the underlying state
      // stayed null — an estimator who never touched the control (because
      // it already looked selected) would submit a NULL onto an immutable
      // column. Seeding here makes the display and the real state agree
      // from the first render; `[id]/revise/page.tsx` is UNCHANGED and
      // keeps the parent estimate's own values via
      // `wizardStateFromEstimateDetail` (wizard.ts, lane L — not touched
      // by this fix).
      jobType: "Residential",
      clientType: "Homeowner",
    },
    ghlPrefill,
  );

  const ghlIdentity: GhlFirstIdentity | undefined = ghlPrefill
    ? { ghlContactId: ghlPrefill.ghlContactId, ghlOpportunityId: ghlPrefill.ghlOpportunityId }
    : undefined;

  return (
    <EstimateWizard
      ratesConfig={ratesConfig}
      scopeItems={scopeItems}
      mode="create"
      initialState={initialState}
      ghlPrefill={ghlPrefill}
      ghlIdentity={ghlIdentity}
    />
  );
}
