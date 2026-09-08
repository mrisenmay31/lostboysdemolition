import { notFound } from "next/navigation";
import { loadRatesConfig } from "@/lib/rates";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEstimate } from "@/lib/estimates/repo";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import { wizardStateFromEstimateDetail } from "@/lib/estimates/wizard";
import { EstimateWizard } from "../../new/EstimateWizard";

/**
 * Server shell for the "revise" flow (estimate redesign, Session 18,
 * 2026-09-08, plan Task W4): loads the parent estimate's full detail
 * (header + line items + financial details), the live rate config, and
 * the active scope_library rows, seeds a fresh `WizardState` via
 * `wizardStateFromEstimateDetail` (L2, `wizard.ts` — see that function's
 * doc comment for the breakdown-collapse / blank-hours / quotedPrice-reset
 * rules it applies), and hands all of it to `<EstimateWizard mode="revise">`.
 *
 * ⚠️ Rewrite note (L1/L2 review addenda): the pre-redesign version of this
 * file spread `resolveReviseCostDefaults`'s OLD field names
 * (`materialsCostRaw`/etc.) directly into a `BuilderInitialValues` object
 * for the retired `EstimateBuilder.tsx`. That whole shape is gone —
 * `wizardStateFromEstimateDetail` now owns the entire seed, breakdown
 * included, so this page does none of that field-by-field assembly
 * itself any more.
 *
 * `dynamic = "force-dynamic"`: same reasoning as `new/page.tsx` — this
 * route reads live rates and a live parent estimate on every request;
 * without an explicit force, Next's static optimizer could otherwise
 * prerender it once and freeze both.
 */
export const dynamic = "force-dynamic";

export default async function ReviseEstimatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let detail;
  try {
    detail = await getEstimate(id);
  } catch {
    notFound();
  }
  const { estimate } = detail;

  // Deliberately NO status-based notFound() guard here — carried forward
  // from the pre-redesign builder (Task 11b live smoke finding). Server
  // Actions that call revalidatePath (every action in actions.ts does, on
  // success) automatically refresh the CURRENT route's Server Component
  // tree — and since a successful revise flips THIS SAME parent to
  // 'superseded' as part of the very save being submitted, a status guard
  // here would fire on that automatic post-save refresh and 404 the page
  // out from under the wizard's own success screen, on every single
  // successful revise, not just a stale-bookmark replay. The scenario
  // this guard would have caught — landing on a revise URL for a row
  // someone else already revised in the meantime — is instead caught at
  // SAVE time: repo.ts's createNewVersion hits the DB's
  // (estimate_number, version) unique constraint and surfaces the same
  // friendly "a newer version already exists" message
  // (lib/estimates/errors.ts) that a genuine concurrent-revise race
  // produces. One failure mode, one place it's handled, and it doesn't
  // break the happy path to do it.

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
    throw new Error(`ReviseEstimatePage: scope_library query failed: ${error.message}`);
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

  const initialState = wizardStateFromEstimateDetail(detail);

  return (
    <>
      {estimate.status === "superseded" ? (
        // Deferred minor (Task 11b review, fix round 1 — carried forward):
        // the detail page never links Revise for a superseded row, but
        // this route itself has no hard guard against a stale
        // bookmark/back-button landing here directly (see the comment
        // above for why removing that guard was necessary). One-line
        // heads-up rather than a block — saving still works (or surfaces
        // the friendly unique-violation message if someone else already
        // revised it).
        <p className="mx-auto w-full max-w-lg bg-warning-soft px-4 py-2 text-xs font-medium text-warning">
          This is an older version — you&apos;re revising v{estimate.version}, not the latest.
        </p>
      ) : null}
      <EstimateWizard
        ratesConfig={ratesConfig}
        scopeItems={scopeItems}
        mode="revise"
        parentId={estimate.id}
        initialState={initialState}
      />
    </>
  );
}
