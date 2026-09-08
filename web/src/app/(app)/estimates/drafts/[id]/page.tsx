import Link from "next/link";
import { notFound } from "next/navigation";
import { loadRatesConfig } from "@/lib/rates";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import { getDraft } from "@/lib/estimates/drafts";
import { parseWizardState } from "@/lib/estimates/wizard";
import { isValidEstimateId } from "@/lib/estimates/ids";
import { EstimateWizard } from "../../new/EstimateWizard";
import { clampStep } from "../../new/_lib/stepQuery";
import { DiscardDraftButton } from "./DiscardDraftButton";

/**
 * Server shell for resuming a saved draft (estimate redesign, Session 18,
 * 2026-09-08, spec §3 "Drafts" / plan Task W4). `getDraft(id)` returns
 * `null` for a missing, discarded, OR already-promoted draft (all three
 * read as "gone" — `drafts.ts`'s own doc comment) — that 404s the route.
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

  const row = await getDraft(id);
  if (!row) {
    notFound();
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

  return (
    <EstimateWizard
      ratesConfig={ratesConfig}
      scopeItems={scopeItems}
      mode="create"
      initialState={state}
      draftId={row.id}
      initialStep={clampStep(row.current_step)}
    />
  );
}
