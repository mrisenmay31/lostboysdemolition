import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { loadRatesConfig } from "@/lib/rates";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import { getDraftAny } from "@/lib/estimates/drafts";
import { parseWizardState } from "@/lib/estimates/wizard";
import { isValidEstimateId } from "@/lib/estimates/ids";
import type { GhlFirstIdentity } from "../../actions";
import { EstimateWizard } from "../../new/EstimateWizard";
import { clampStep } from "../../new/_lib/stepQuery";
import { DiscardDraftButton } from "./DiscardDraftButton";

/**
 * Server shell for resuming a saved draft (estimate redesign, Session 18,
 * 2026-09-08, spec §3 "Drafts" / plan Task W4).
 *
 * Fix round 1 (adversarial review, C2): this route uses `getDraftAny`, NOT
 * `getDraft` — `getDraft`'s "promoted/discarded reads as gone" contract is
 * exactly wrong here. A successful save from THIS page calls
 * `markDraftPromoted` then `revalidatePath("/estimates")`, which re-renders
 * this same route out from under the wizard's own success screen; with
 * `getDraft`, that automatic re-render would 404 a page that just
 * successfully saved. `getDraftAny` returns the row's real state so the
 * three outcomes are handled explicitly:
 *   - missing (or a malformed id) -> `notFound()`.
 *   - promoted -> `redirect()` to the estimate it became — the estimator
 *     lands on the real saved estimate instead of a 404 or a stale wizard.
 *   - discarded -> a friendly "this draft was discarded" page.
 *   - otherwise -> resume as normal.
 *
 * `parseWizardState(row.payload)` returning `null` means the stored
 * payload doesn't match the current `WizardState` shape (a corrupted blob,
 * or one written by a since-changed schema version) — rather than 404 or
 * throw, this renders a small friendly page offering to discard it, since
 * the draft genuinely cannot be resumed but a hard 404 would look like a
 * bug rather than an explained dead end.
 *
 * `dynamic = "force-dynamic"`: same reasoning as `new/page.tsx` and
 * `[id]/revise/page.tsx` — live rates + a live draft row on every request.
 */
export const dynamic = "force-dynamic";

export default async function ResumeDraftPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isValidEstimateId(id)) {
    notFound();
  }

  const row = await getDraftAny(id);
  if (!row) {
    notFound();
  }

  if (row.promoted_estimate_id) {
    redirect(`/estimates/${row.promoted_estimate_id}`);
  }

  if (row.discarded_at) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 p-4">
        <h1 className="m-0 text-xl font-bold">This draft was discarded</h1>
        <p className="m-0 text-sm text-muted">
          It can&apos;t be resumed. Start a fresh estimate, or pick a different one from the list.
        </p>
        <Link
          href="/estimates"
          className="flex h-[50px] items-center justify-center rounded-[12px] border border-line bg-surface text-[15px] font-bold text-ink"
        >
          Back to estimates
        </Link>
      </div>
    );
  }

  const state = parseWizardState(row.payload);
  if (!state) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 p-4">
        <h1 className="m-0 text-xl font-bold">This draft can&apos;t be opened</h1>
        <p className="m-0 text-sm text-muted">
          Its saved contents no longer match what the estimate builder expects. You can discard
          it and start a fresh estimate instead.
        </p>
        <div className="flex gap-3">
          <DiscardDraftButton draftId={row.id} />
          <Link
            href="/estimates/new"
            className="flex h-[50px] flex-1 items-center justify-center rounded-[12px] border border-line bg-surface text-[15px] font-bold text-ink"
          >
            New estimate
          </Link>
        </div>
      </div>
    );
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
    throw new Error(`ResumeDraftPage: scope_library query failed: ${error.message}`);
  }

  const scopeItems: ScopeLibraryItem[] = (data ?? []).map((r) => ({
    id: r.id as string,
    name: r.name as string,
    defaultDescription: r.default_description as string,
    defaultLaborHours: Number(r.default_labor_hours),
    defaultDumpCount: Number(r.default_dump_count),
    defaultMaterialsCost: r.default_materials_cost === null ? null : Number(r.default_materials_cost),
    jobTypeApplicability: (r.job_type_applicability as string[] | null) ?? [],
  }));

  // W fix round 3 (task-W-review-2.md New Breakage): the draft PAYLOAD is
  // now the source of truth for a GHL-first identity on resume — the same
  // `ghlIdentity` prop `new/page.tsx` seeds from `?ghlOpportunityId=`, just
  // sourced from `state.ghlIdentity` (wizard.ts) instead of a fresh GHL
  // fetch. This is what makes the draft-route flip's real navigation
  // (item 2) and a resume from the drafts list both keep the link — the
  // flip URL itself never carries `?ghlOpportunityId=` and doesn't need to.
  // `WizardState.ghlIdentity.ghlContactId` is optional (`?:`) while
  // `GhlFirstIdentity.ghlContactId` is required-but-nullable; `?? null`
  // bridges the two shapes.
  const ghlIdentity: GhlFirstIdentity | null = state.ghlIdentity
    ? {
        ghlContactId: state.ghlIdentity.ghlContactId ?? null,
        ghlOpportunityId: state.ghlIdentity.ghlOpportunityId,
      }
    : null;

  return (
    <EstimateWizard
      ratesConfig={ratesConfig}
      scopeItems={scopeItems}
      mode="create"
      initialState={state}
      draftId={row.id}
      initialStep={clampStep(row.current_step)}
      // W fix round 2 (item 2): the wizard's draft-route flip is now a
      // real `router.replace` navigation, which remounts EstimateWizard
      // from THIS page's fresh props — seeding `draftSavedAt` from the
      // row's own `updated_at` means the remount shows "Saved · <time>"
      // immediately instead of blank until the next save.
      initialDraftSavedAt={row.updated_at}
      ghlIdentity={ghlIdentity}
    />
  );
}
