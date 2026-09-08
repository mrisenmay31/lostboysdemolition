"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, Stepper } from "@/components/ui";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import { denverDateTime } from "@/lib/format";
import { stepIsComplete, initialWizardState, type WizardState } from "@/lib/estimates/wizard";
import type { RatesConfig } from "@/lib/rates";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import type { EstimatePrefill } from "@/lib/ghl/prefill";
import type { GhlFirstIdentity } from "../actions";
import { saveDraftAction } from "../actions";
import { createWizardReducer, initialReducerState } from "./_lib/wizardReducer";
import { buildStepQuery, resolveInitialStep, type WizardStep } from "./_lib/stepQuery";
import { describeMissing, nextStepLabel, STEP_NAMES } from "./_lib/stepLabels";
import { reconcileUntouchedPrices } from "./_lib/reconcilePrices";
import { JobStep } from "./_steps/JobStep";
import { ClientStep } from "./_steps/ClientStep";
import { FinancialStep } from "./_steps/FinancialStep";
import { ReviewStep, type SavedEstimateResult } from "./_steps/ReviewStep";
import { SuccessScreen } from "./_components/SuccessScreen";

/**
 * Lost Boys Demolition — web app — estimate builder redesign, Session 18,
 * 2026-09-08, spec §3 "The flow" / plan Task W1. The four-step wizard
 * shell: `Stepper` header (tapping a done step goes back), one step's
 * content at a time (never all four kept mounted behind CSS `hidden` the
 * way the static mockup does — see `LinePriceTable`'s doc comment for why
 * that matters for correctness), a fixed-bottom Back/Next action bar for
 * steps 1–3, and Review's own three Save actions in-content (see
 * `ReviewStep`'s doc comment for why that departs from the mockup's
 * single reused button). "Save as draft" and the picker gate live in a
 * persistent header strip shown on every step, per the brief.
 *
 * `new/page.tsx`, `[id]/revise/page.tsx`, and `drafts/[id]/page.tsx`
 * (W4) are the three server-component callers.
 */
export interface EstimateWizardProps {
  ratesConfig: RatesConfig;
  scopeItems: readonly ScopeLibraryItem[];
  mode: "create" | "revise";
  parentId?: string;
  initialState: WizardState;
  draftId?: string | null;
  /** W fix 0 (controller ruling, 2026-09-08): the step to open on when the
   *  URL carries no valid `?step=` — `drafts/[id]/page.tsx` passes the
   *  resumed draft's own `current_step` here (clamped via `clampStep`),
   *  per spec §3 "Drafts": "opening one resumes at the saved step on any
   *  device". `new/page.tsx` and `[id]/revise/page.tsx` both leave this
   *  unset, so they keep resolving to step 1 exactly as before this fix
   *  (see `resolveInitialStep`, `_lib/stepQuery.ts`). */
  initialStep?: WizardStep;
  ghlPrefill?: EstimatePrefill | null;
  ghlIdentity?: GhlFirstIdentity | null;
}

export function EstimateWizard({
  ratesConfig,
  scopeItems,
  mode,
  parentId,
  initialState,
  draftId = null,
  initialStep,
  ghlIdentity,
}: EstimateWizardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { estimator } = useEstimator();

  const reducer = createWizardReducer(ratesConfig.rates);
  // W fix 0: resuming a draft (draftId set at construction, i.e. this
  // mount came from `drafts/[id]/page.tsx`) reconciles untouched line
  // prices against the CURRENT bid immediately — rates may have drifted
  // since the draft was saved — regardless of which step it resumes at.
  // This is the "on draft resume" leg of the addenda's rule; the
  // "on entering Review" leg (below, the prevStepRef effect) is separate
  // and covers every wizard — draft-resumed or not — transitioning INTO
  // step 4 later in the session.
  const initialData = draftId ? reconcileUntouchedPrices(initialState, ratesConfig.rates) : initialState;
  const [reducerState, dispatch] = useReducer(
    reducer,
    initialReducerState({
      data: initialData,
      step: resolveInitialStep(searchParams.get("step"), initialStep),
      draftId,
    }),
  );
  const [savedResult, setSavedResult] = useState<SavedEstimateResult | null>(null);

  // Keep the URL's ?step=&draft= query string in sync with the reducer —
  // both on every step change AND once "Save as draft" first mints an id.
  useEffect(() => {
    router.replace(`${pathname}${buildStepQuery(reducerState.step, reducerState.draftId)}`, {
      scroll: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducerState.step, reducerState.draftId]);

  // Addenda (L1/L2 review): reconcile untouched line prices against the
  // CURRENT calculated bid the moment Review is entered — rates may have
  // drifted since a draft was saved or since Financial was last visited,
  // and the quotedPrice-null <=> line-sum-equals-bid invariant is only
  // maintained by resetLinePrices/applyLineEdit, not by mere persistence.
  const prevStepRef = useRef(reducerState.step);
  useEffect(() => {
    if (reducerState.step === 4 && prevStepRef.current !== 4) {
      dispatch({
        type: "SET_DATA",
        data: reconcileUntouchedPrices(reducerState.data, ratesConfig.rates),
      });
    }
    prevStepRef.current = reducerState.step;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducerState.step]);

  function patch(partial: Partial<WizardState>, opts?: { resetPrices?: boolean }) {
    dispatch({ type: "PATCH", patch: partial, resetPrices: opts?.resetPrices });
  }

  function goToStep(step: WizardStep) {
    dispatch({ type: "SET_STEP", step });
  }

  function handleNext() {
    const check = stepIsComplete(reducerState.step, reducerState.data);
    if (!check.ok) return; // defensive — the button is already disabled
    goToStep((reducerState.step + 1) as WizardStep);
  }

  async function handleSaveDraft() {
    if (!estimator) return;
    dispatch({ type: "SET_SAVING", saving: true });
    const result = await saveDraftAction(
      { id: reducerState.draftId, payload: reducerState.data, step: reducerState.step },
      estimator,
    );
    if (!result.ok) {
      dispatch({ type: "SET_ERROR", error: result.error });
      return;
    }
    dispatch({
      type: "SET_DRAFT_SAVED",
      draftId: result.draft.id,
      savedAt: result.draft.updated_at,
    });
  }

  function handleNewEstimate() {
    setSavedResult(null);
    dispatch({
      type: "SET_DATA",
      data: initialWizardState({
        estimateDate: initialState.estimateDate,
        markupPct: ratesConfig.defaultMarkupPct,
      }),
    });
    goToStep(1);
  }

  if (savedResult) {
    return (
      <SuccessScreen
        mode={mode}
        result={savedResult}
        onNewEstimate={mode === "create" ? handleNewEstimate : undefined}
      />
    );
  }

  const stepCheck = stepIsComplete(reducerState.step, reducerState.data);
  const currentIndex0 = reducerState.step - 1;

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-canvas">
      <div className="sticky top-0 z-10 grid gap-2 border-b border-line bg-surface px-3.5 pb-2 pt-3">
        <Stepper
          steps={[...STEP_NAMES]}
          current={currentIndex0}
          onSelect={(i) => {
            // "tapping a done step goes back" (brief) — only steps strictly
            // before the current one are reachable this way.
            if (i < currentIndex0) goToStep((i + 1) as WizardStep);
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={!estimator || reducerState.saving}
            className="border-0 bg-transparent p-0 text-xs font-bold text-accent disabled:opacity-50"
          >
            Save as draft
          </button>
          {reducerState.draftSavedAt ? (
            <span className="text-xs text-muted">Saved · {denverDateTime(reducerState.draftSavedAt)}</span>
          ) : null}
        </div>
        {!estimator ? (
          <p className="m-0 text-xs font-semibold text-danger">Pick who&apos;s estimating first.</p>
        ) : null}
        {reducerState.error ? (
          <p className="m-0 text-xs font-semibold text-danger">{reducerState.error}</p>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 pb-28 pt-3">
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="m-0 text-xl font-extrabold tracking-tight">{STEP_NAMES[currentIndex0]}</h3>
          <span className="text-xs font-semibold text-muted">Step {reducerState.step} of 4</span>
        </div>

        {reducerState.step === 1 ? (
          <JobStep state={reducerState.data} scopeItems={scopeItems} patch={patch} />
        ) : reducerState.step === 2 ? (
          <ClientStep state={reducerState.data} patch={patch} />
        ) : reducerState.step === 3 ? (
          <FinancialStep state={reducerState.data} ratesConfig={ratesConfig} patch={patch} />
        ) : (
          <ReviewStep
            state={reducerState.data}
            ratesConfig={ratesConfig}
            estimator={estimator}
            mode={mode}
            parentId={parentId}
            draftId={reducerState.draftId}
            ghlIdentity={ghlIdentity}
            patch={patch}
            onEditLine={(index, price) => dispatch({ type: "APPLY_LINE_EDIT", index, price })}
            onSaved={setSavedResult}
          />
        )}
      </div>

      {reducerState.step < 4 ? (
        <div className="fixed inset-x-0 bottom-0 z-10 flex gap-2 bg-gradient-to-t from-canvas from-70% to-transparent px-3.5 pb-6 pt-3">
          {reducerState.step > 1 ? (
            <Button variant="secondary" className="flex-1" onClick={() => goToStep((reducerState.step - 1) as WizardStep)}>
              Back
            </Button>
          ) : null}
          <div className="grid flex-[2] gap-1">
            <Button
              variant="primary"
              className="w-full"
              disabled={!stepCheck.ok || !estimator}
              onClick={handleNext}
            >
              {nextStepLabel(reducerState.step as 1 | 2 | 3)}
            </Button>
            {!stepCheck.ok ? (
              <p className="m-0 text-center text-xs text-muted">{describeMissing(stepCheck.missing)}</p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="fixed inset-x-0 bottom-0 z-10 bg-gradient-to-t from-canvas from-70% to-transparent px-3.5 pb-6 pt-3">
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => goToStep((reducerState.step - 1) as WizardStep)}
          >
            Back
          </Button>
        </div>
      )}
    </div>
  );
}

export default EstimateWizard;
