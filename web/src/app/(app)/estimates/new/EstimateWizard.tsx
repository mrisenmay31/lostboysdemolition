"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Button, Stepper } from "@/components/ui";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import { denverDateTime } from "@/lib/format";
import {
  stepIsComplete,
  initialWizardState,
  wizardStateToEstimateDraft,
  type WizardState,
} from "@/lib/estimates/wizard";
import type { RatesConfig } from "@/lib/rates";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import type { EstimatePrefill } from "@/lib/ghl/prefill";
import type { GhlFirstIdentity } from "../actions";
import { createEstimateAction, newVersionAction, pushEstimateAction, saveDraftAction } from "../actions";
import { createWizardReducer, initialReducerState } from "./_lib/wizardReducer";
import { mergeStepQuery, resolveInitialStep, type WizardStep } from "./_lib/stepQuery";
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
 * that matters for correctness), a fixed-bottom Back/primary action bar on
 * every step (fix round 1, I6: Review's PRIMARY save action moved into
 * this footer, mockup line 250 — only the SECONDARY no-push "Save
 * estimate" stays in `ReviewStep`'s own content). "Save as draft" and the
 * picker gate live in a persistent header strip shown on every step, per
 * the brief.
 *
 * `new/page.tsx`, `[id]/revise/page.tsx`, and `drafts/[id]/page.tsx`
 * (W4) are the three server-component callers.
 *
 * ── Fix round 1 (adversarial review, 2026-09-08) — URL sync (C1, I1) ──
 * The URL is kept in sync with `window.history.replaceState`, never
 * `router.replace` — Next ≥14.1 integrates `history.replaceState` with
 * `useSearchParams()`/`usePathname()` for THIS tab without a server
 * round-trip, so a step change can never re-render the server page (which
 * is what used to silently drop `?ghlOpportunityId=` and turn a real
 * `ghlIdentity` into `undefined` on an already-mounted wizard — see
 * `ghlIdentity`'s own doc comment on `WizardReducerState`). `mergeStepQuery`
 * only ever touches the `step` key and PRESERVES every other param, and
 * never writes `draft` (I1: `/estimates/new` never reads `?draft=` — only
 * `/estimates/drafts/[id]` does, as a PATH). `pathRef` — not `usePathname()`
 * — is this component's own source of truth for what it has already
 * written to the URL bar: `history.replaceState` changing the PATH is not
 * guaranteed to be reflected back through `usePathname()`'s hook value the
 * way a query-string change is, so trusting `usePathname()` after this
 * component redirects itself (I1's "switch to /estimates/drafts/<id> after
 * the first successful Save as draft") could otherwise flip-flop the URL
 * back and forth on every subsequent step change.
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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { estimator } = useEstimator();

  const reducer = createWizardReducer(ratesConfig.rates);
  const startStep = resolveInitialStep(searchParams.get("step"), initialStep);
  // Fix round 1 (C3): reconcile untouched line prices before the FIRST
  // render whenever this mount could be showing stale prices Review has
  // never had a chance to fix — either a resumed draft (rates may have
  // drifted since it was saved, regardless of which step it resumes at)
  // OR the wizard starting directly on Review (revise always seeds real
  // parent prices via `wizardStateFromEstimateDetail`; SET_STEP's own
  // inline reconciliation only fires on a DISPATCHED transition, so a
  // direct initial landing on step 4 needs this same treatment here).
  const initialData =
    draftId !== null || startStep === 4
      ? reconcileUntouchedPrices(initialState, ratesConfig.rates)
      : initialState;
  const [reducerState, dispatch] = useReducer(
    reducer,
    initialReducerState({
      data: initialData,
      step: startStep,
      draftId,
      ghlIdentity: ghlIdentity ?? null,
    }),
  );
  const [savedResult, setSavedResult] = useState<SavedEstimateResult | null>(null);
  const [savingKind, setSavingKind] = useState<"send" | "save" | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);

  // This component's own authoritative record of what it has written as
  // the URL's PATH — see the module doc comment for why this can't just
  // re-read `usePathname()` after the I1 redirect.
  const pathRef = useRef(pathname);
  const contentRef = useRef<HTMLDivElement>(null);

  // Keep the URL in sync — `?step=` on every step change, and (I1) the
  // PATH itself flips from `/estimates/new` to `/estimates/drafts/<id>`
  // the moment a draft is first saved, so a page reload actually resumes
  // it (`/estimates/new?draft=<id>` was never read by anything). A
  // resumed draft's path already starts with `/estimates/drafts/`, so this
  // is a no-op for it — only the bare `/estimates/new` case redirects.
  useEffect(() => {
    if (reducerState.draftId && !pathRef.current.startsWith("/estimates/drafts/")) {
      pathRef.current = `/estimates/drafts/${reducerState.draftId}`;
    }
    const nextSearch = mergeStepQuery(searchParams.toString(), reducerState.step);
    window.history.replaceState(null, "", `${pathRef.current}${nextSearch}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducerState.step, reducerState.draftId]);

  // Fix round 1 (M1): the mockup scrolls its content pane to the top on
  // every step change (`$(".content").scrollTop = 0`).
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
  }, [reducerState.step]);

  function patch(partial: Partial<WizardState>, opts?: { resetPrices?: boolean }) {
    dispatch({ type: "PATCH", patch: partial, resetPrices: opts?.resetPrices });
  }

  function goToStep(step: WizardStep) {
    dispatch({ type: "SET_STEP", step });
  }

  const stepCheck = stepIsComplete(reducerState.step, reducerState.data);

  function handleNext() {
    if (!stepCheck.ok) return; // defensive — the button is already disabled
    goToStep((reducerState.step + 1) as WizardStep);
  }

  async function handleSaveDraft() {
    if (!estimator) return;
    dispatch({ type: "SET_SAVING", saving: true });
    try {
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
    } catch (err) {
      // Fix round 1 (I7): a network failure used to leave `saving: true`
      // forever (no catch at all) — SET_ERROR already clears `saving`.
      dispatch({ type: "SET_ERROR", error: err instanceof Error ? err.message : String(err) });
    }
  }

  /** Fix round 1 (I6): the wizard-level save orchestration, called by
   *  BOTH the footer's primary action and `ReviewStep`'s in-content
   *  secondary "Save estimate" button — `push` decides whether a
   *  successful save also calls `pushEstimateAction`. */
  async function handleSave(push: boolean) {
    setSaveError(null);
    setFieldErrors([]);

    if (!estimator) {
      setSaveError("Pick who's estimating first.");
      return;
    }
    if (!stepCheck.ok) {
      setSaveError(`Missing: ${describeMissing(stepCheck.missing)}`);
      return;
    }

    setSavingKind(push ? "send" : "save");
    const draft = wizardStateToEstimateDraft(reducerState.data);
    try {
      const result =
        mode === "revise" && parentId
          ? await newVersionAction(parentId, draft, estimator, reducerState.draftId ?? undefined)
          : await createEstimateAction(
              draft,
              estimator,
              reducerState.ghlIdentity ?? undefined,
              reducerState.draftId ?? undefined,
            );

      if (!result.ok) {
        setSaveError(result.error);
        setFieldErrors(result.fieldErrors ?? []);
        return;
      }

      let pushWarning: string | undefined;
      if (push) {
        const pushResult = await pushEstimateAction(result.estimate.id);
        if (!pushResult.ok) pushWarning = pushResult.error;
      }

      setSavedResult({
        estimate: result.estimate,
        ...(pushWarning ? { pushWarning } : {}),
        ...(result.linkWarning ? { linkWarning: result.linkWarning } : {}),
        ...(result.draftWarning ? { draftWarning: result.draftWarning } : {}),
      });
    } catch (err) {
      // Fix round 1 (I7): the old try/finally had no catch — a thrown
      // network/server error escaped uncaught, leaving `savingKind` stuck
      // and no message on screen.
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingKind(null);
    }
  }

  function handleNewEstimate() {
    setSavedResult(null);
    setSaveError(null);
    setFieldErrors([]);
    // Fix round 1 (I1): undo the earlier redirect to the drafts path, if
    // any, so the freshly-reset wizard's URL goes back to a bare
    // /estimates/new instead of re-adopting the just-promoted draft's path.
    pathRef.current = "/estimates/new";
    dispatch({
      type: "RESET",
      data: initialWizardState({
        estimateDate: initialState.estimateDate,
        markupPct: ratesConfig.defaultMarkupPct,
      }),
    });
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

  const currentIndex0 = reducerState.step - 1;
  const isPathB = reducerState.data.isPathB;
  const primaryLabel = isPathB ? "Save estimate" : "Save and send to GHL";
  const primarySaving = isPathB ? savingKind === "save" : savingKind === "send";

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
          {/* Fix round 1 (M4): a real 44px tap target instead of a bare,
              unsized <button> — the D2 quiet/md convention as-is (no
              className override here: Tailwind's cascade order for
              conflicting utility classes is NOT the same as source-string
              order, so overriding Button's own size classes via a passed
              `className` is not a safe way to keep the 44px height while
              only tweaking padding/text size). */}
          <Button
            type="button"
            variant="quiet"
            size="md"
            onClick={handleSaveDraft}
            disabled={!estimator || reducerState.saving}
          >
            Save as draft
          </Button>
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

      <div ref={contentRef} className="flex-1 overflow-y-auto px-3.5 pb-28 pt-3">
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
            patch={patch}
            onEditLine={(index, price) => dispatch({ type: "APPLY_LINE_EDIT", index, price })}
            onSaveEstimateOnly={() => handleSave(false)}
            savingKind={savingKind}
            error={saveError}
            fieldErrors={fieldErrors}
            stepComplete={stepCheck.ok}
          />
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 flex gap-2 bg-gradient-to-t from-canvas from-70% to-transparent px-3.5 pb-6 pt-3">
        {reducerState.step > 1 ? (
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => goToStep((reducerState.step - 1) as WizardStep)}
          >
            Back
          </Button>
        ) : null}
        <div className="grid flex-[2] gap-1">
          {reducerState.step < 4 ? (
            <Button
              variant="primary"
              className="w-full"
              disabled={!stepCheck.ok || !estimator}
              onClick={handleNext}
            >
              {nextStepLabel(reducerState.step as 1 | 2 | 3)}
            </Button>
          ) : (
            // Fix round 1 (I6): Review's PRIMARY save action lives in the
            // footer (mockup line 250) — "Save and send to GHL" normally,
            // or "Save estimate" itself when Record only is on (there is
            // no send action to be primary in that case).
            <Button
              variant="primary"
              className="w-full"
              disabled={!stepCheck.ok || !estimator || savingKind !== null}
              onClick={() => handleSave(!isPathB)}
            >
              {primarySaving ? "Saving…" : primaryLabel}
            </Button>
          )}
          {/* Fix round 1 (M3): the same missing-field hint steps 1-3 show,
              now also shown for Review (a required quote-override reason,
              most commonly). */}
          {!stepCheck.ok ? (
            <p className="m-0 text-center text-xs text-muted">{describeMissing(stepCheck.missing)}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default EstimateWizard;
