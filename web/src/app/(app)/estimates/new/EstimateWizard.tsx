"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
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
import {
  canSaveDraft,
  chooseUrlWriter,
  mergeStepQuery,
  resolveInitialStep,
  type WizardStep,
} from "./_lib/stepQuery";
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
 * ── Fix round 1 (adversarial review, 2026-09-08) — URL sync (C1) ──
 * The URL's `?step=` is kept in sync with `window.history.replaceState`,
 * never `router.replace` — Next ≥14.1 integrates `history.replaceState`
 * with `useSearchParams()`/`usePathname()` for THIS tab without a server
 * round-trip, so a step-only change can never re-render the server page
 * (which is what used to silently drop `?ghlOpportunityId=` and turn a
 * real `ghlIdentity` into `undefined` on an already-mounted wizard — see
 * `ghlIdentity`'s own doc comment on `WizardReducerState`). `mergeStepQuery`
 * only ever touches the `step` key and PRESERVES every other param.
 *
 * ── W fix round 2 (2026-09-08) — the draft-route flip is a REAL
 * navigation, not a fake one (item 2) ──
 * Round 1 flipped the URL BAR's path from `/estimates/new` to
 * `/estimates/drafts/<id>` via `history.replaceState` on the first
 * successful "Save as draft" (I1) — this changed what the address bar
 * showed (so a reload resumed the draft) but left the Next ROUTER TREE
 * still mounted as `/estimates/new`, since `history.replaceState` never
 * talks to the App Router. Every later action that revalidates (every
 * mutating action in `actions.ts` does) therefore re-rendered the
 * router's actual page — `new/page.tsx` — which reran GHL-prefill
 * loading and, worse, remounted this whole `EstimateWizard` from
 * `new/page.tsx`'s fresh props on every draft save after the first,
 * losing "Saved · time", in-flight keystrokes, and scroll position.
 * Fixed by making the flip a real navigation: `router.replace(
 * \`/estimates/drafts/<id>?step=<n>\`, { scroll: false })`, fired the
 * moment `reducerState.draftId` first transitions to non-null while the
 * browser is still on a path that doesn't already start with
 * `/estimates/drafts/` (amended round 4: it is RE-FIRED, last-wins, on
 * every step change that lands before that navigation commits — see the
 * INVARIANT block below; "exactly once" was round 3's `flippedRef`, which
 * is gone). This DOES cause one deliberate remount (a fresh
 * `drafts/[id]/page.tsx` render) — an ACCEPTED consequence, not a bug:
 * `drafts/[id]/page.tsx` passes `initialDraftSavedAt={row.updated_at}`
 * back into this component so the remount shows "Saved · <time>"
 * immediately rather than blank, and because Server Actions invoked from
 * a mounted client tree automatically refresh the CURRENT route, once
 * the wizard is truly on the drafts route a later FULL Save
 * (`createEstimateAction`, which `markDraftPromotedBestEffort`s the
 * draft) triggers `drafts/[id]/page.tsx`'s own `getDraftAny` →
 * `promoted_estimate_id` → `redirect()` leg (see that file's C2 doc
 * comment) — so on the drafts route, the final Save lands the estimator
 * on the estimate DETAIL page, not this component's `SuccessScreen`; the
 * detail page's push/identity panels carry any `pushWarning`/
 * `linkWarning`/`draftWarning` that would otherwise have shown here.
 * `window.history.replaceState` remains in use ONLY for the ordinary
 * step-only sync on a route whose PATH already matches (i.e. every
 * render that isn't this one-time flip) — see `mergeStepQuery`.
 *
 * ── W fix round 2 (2026-09-08) — drafts are create-mode only (item 1) ──
 * A draft row has no `mode`/`parentId` of its own, so resuming one always
 * re-enters via `mode="create"` — "Save as draft" is hidden entirely in
 * `mode="revise"` (`canSaveDraft`, `_lib/stepQuery.ts`) and
 * `handleSaveDraft` is a guaranteed no-op there too, so a stray call
 * can't silently mint a duplicate v1 alongside the real revise chain.
 *
 * ══ INVARIANT (W fix round 4, 2026-09-08 — task-W-review-3.md) ══
 * THIS COMPONENT NEVER CALLS `window.history.replaceState` WHILE A
 * NAVIGATION IT STARTED MAY STILL BE PENDING.
 *
 * Next 16's App Router PATCHES `window.history.replaceState`
 * (`next/dist/client/components/app-router.js:268-279`): any non-internal
 * call carrying a `url` runs `applyUrlFromHistoryPushReplace` (`:237-247`),
 * which dispatches `ACTION_RESTORE`. A RESTORE (like a NAVIGATE) arriving
 * while the action queue has something pending marks that pending action
 * `discarded = true` (`app-router-instance.js:147-153`), and `runAction`'s
 * `handleResult` (`:80-93`) then never applies its state. So a
 * `replaceState` fired while our own `router.replace` is in flight does not
 * merely race it — it CANCELS it. `router.replace` sets `pending`
 * synchronously (`:75-77`) and the drafts route is `force-dynamic`, so that
 * in-flight window is a full server render — plenty of time for a
 * "Save as draft, then tap Next" gesture to land inside it.
 *
 * Two consequences, both implemented below:
 *  1. The sync effect re-decides via `chooseUrlWriter` on EVERY step/draftId
 *     change: while the flip is owed it re-fires `router.replace` (Next's
 *     queue is last-wins, so the newer navigation carries the newer `?step=`
 *     into the remount) and NEVER falls through to `replaceState`. Round 3's
 *     `flippedRef` did exactly that fall-through and silently killed the
 *     ruled one-time flip for the rest of the mount; it is gone.
 *  2. `handleNewEstimate` on the drafts route navigates to `/estimates/new`
 *     and RETURNS — it does not dispatch `RESET`, because `RESET` changes
 *     `step` and `draftId`, which re-runs the sync effect on the next commit
 *     and (with `draftId` now null) would `replaceState` the navigation away.
 *     The navigation mounts a fresh `EstimateWizard` from `new/page.tsx`
 *     with fresh refs and `initialWizardState` — a stronger reset than the
 *     dispatch it replaces.
 *
 * Any future effect in this component that syncs the URL on another
 * dependency must honour the same invariant.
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
  /** W fix round 2 (item 2): `drafts/[id]/page.tsx` passes the resumed
   *  row's own `updated_at` (ISO string) here so a wizard REMOUNTED by
   *  the one-time draft-route flip (see the module doc comment) shows
   *  "Saved · <time>" immediately instead of blank until the next save.
   *  `new/page.tsx` and `[id]/revise/page.tsx` both leave this unset. */
  initialDraftSavedAt?: string | null;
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
  initialDraftSavedAt = null,
  ghlIdentity,
}: EstimateWizardProps) {
  const router = useRouter();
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
      draftSavedAt: initialDraftSavedAt,
      ghlIdentity: ghlIdentity ?? null,
    }),
  );
  const [savedResult, setSavedResult] = useState<SavedEstimateResult | null>(null);
  const [savingKind, setSavingKind] = useState<"send" | "save" | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);

  // W fix round 2 (item 2): the draft-route flip is a real navigation
  // (`router.replace`), never a fake URL-bar rewrite — see the module doc
  // comment for the full "why".
  //
  // W fix round 4 (task-W-review-3.md Breakage #1): the decision of WHICH
  // writer runs is `chooseUrlWriter` (`_lib/stepQuery.ts`, pure + tested).
  // While the flip is owed — create mode, a draft id exists, and the
  // browser is not yet on `/estimates/drafts/` — this effect fires
  // `router.replace` EVERY time it runs, including runs that land inside
  // an earlier replace's in-flight window (the drafts route is
  // `force-dynamic`, so that window is a full server render, and
  // "Save as draft" → "Next" is a natural two-tap gesture). Next's action
  // queue is last-wins for navigations, so the newer replace discards the
  // older pending one and carries the newer `?step=` into the remount.
  //
  // Round 3's `flippedRef` (removed) made the second run fall through to
  // `window.history.replaceState` instead — which, per the module
  // invariant, dispatches ACTION_RESTORE and CANCELS the pending flip, so
  // the ruled one-time flip silently never happened for the rest of the
  // mount (URL back on `/estimates/new`, router tree agreeing, `draftId`
  // set, no path left to re-fire from). The `"sync"` branch below is
  // therefore only ever reached on a path that already matches the route
  // this wizard is mounted on, where no navigation of ours can be pending:
  // a resumed draft, revise mode, or `/estimates/new` before any save.
  useEffect(() => {
    const writer = chooseUrlWriter({ mode, draftId: reducerState.draftId, pathname });
    if (writer === "navigate") {
      router.replace(`/estimates/drafts/${reducerState.draftId}?step=${reducerState.step}`, {
        scroll: false,
      });
      return;
    }
    // Final fix wave (Session 20, 2026-09-08, final-review.md Minor #9):
    // strip the GHL-first identity params exactly when the reducer's own
    // `ghlIdentity` is null — true from the start on an ordinary mount,
    // and true again the moment "New estimate" dispatches RESET (which
    // already nulls `ghlIdentity`, see wizardReducer.ts). See
    // mergeStepQuery's doc comment for the full invariant this keeps.
    const nextSearch = mergeStepQuery(searchParams.toString(), reducerState.step, {
      stripGhlIdentity: reducerState.ghlIdentity === null,
    });
    window.history.replaceState(null, "", `${pathname}${nextSearch}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducerState.step, reducerState.draftId, reducerState.ghlIdentity, mode]);

  // W fix round 3, Minor A (task-W-review-2.md): this effect also fires on
  // FIRST MOUNT (every `useEffect` does), which defeats the flip's own
  // `{ scroll: false }` — the deliberately-accepted remount after the
  // first draft save would otherwise jump to the top of the page anyway,
  // exactly what `scroll: false` was meant to avoid. `hasScrolledRef`
  // skips the very first run; every subsequent step change still scrolls.
  const hasScrolledRef = useRef(false);

  // W fix round 2 (item 3 — M1 was ineffective): the mockup scrolls its
  // content pane to the top on every step change
  // (`$(".content").scrollTop = 0`), but the wizard's own content `<div>`
  // is never actually the scroll container in practice (it has no bounded
  // height to scroll within — the outer shell only sets `min-h-[100dvh]`,
  // so the WINDOW is what scrolls). `window.scrollTo` is the fix; guarded
  // for `typeof window !== "undefined"` even though this only ever runs
  // client-side (a `"use client"` component's `useEffect`), matching the
  // house convention of never assuming a global exists inside a `useEffect`
  // body.
  useEffect(() => {
    if (!hasScrolledRef.current) {
      hasScrolledRef.current = true;
      return;
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0 });
    }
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
    // W fix round 2 (item 1): drafts are a create-mode-only concept — see
    // `canSaveDraft`'s doc comment. The header strip already hides this
    // control in revise mode, but the handler is guarded independently
    // so a stray call (e.g. a leftover keyboard shortcut, a future caller)
    // can never mint a duplicate v1 alongside the real revise chain.
    if (!canSaveDraft(mode)) return;
    if (!estimator) return;
    dispatch({ type: "SET_SAVING", saving: true });
    try {
      // W fix round 3 (task-W-review-2.md New Breakage): `reducerState.data`
      // alone doesn't carry the GHL-first identity — that lives on
      // `reducerState.ghlIdentity` (captured once at construction, see its
      // own doc comment on `WizardReducerState`). Merge it into the saved
      // payload so `WizardState.ghlIdentity` (wizard.ts) round-trips
      // through a draft save/resume — without this, the draft-route flip's
      // real navigation (item 2 of round 2) remounts the wizard with
      // `ghlIdentity: null` and a GHL-first estimate saves unlinked with
      // no warning.
      const payload: WizardState = { ...reducerState.data, ghlIdentity: reducerState.ghlIdentity };
      const result = await saveDraftAction(
        { id: reducerState.draftId, payload, step: reducerState.step },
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
    // W fix round 3, Minor C (task-W-review-2.md): round 2's own comment
    // here ("the browser is already on the bare /estimates/new path
    // whenever this runs") OVERSTATED the accepted consequence — that
    // holds only when `markDraftPromotedBestEffort` SUCCEEDS.
    // `drafts/[id]/page.tsx`'s redirect leg fires off `promoted_estimate_id`,
    // which that best-effort call sets; if it instead FAILS (logged as a
    // `draftWarning`, never thrown), `promoted_estimate_id` stays null, the
    // drafts page re-renders WITHOUT redirecting, and THIS SAME component
    // instance renders `SuccessScreen` while still sitting on
    // `/estimates/drafts/<old-draft-id>`. Without a branch here, "New
    // estimate" would reset the wizard's DATA but leave the URL on the OLD
    // draft's path, so the next "Save as draft" would create a NEW draft
    // while the address bar kept showing the OLD one and a reload would
    // resume the wrong draft.
    //
    // W fix round 4 (task-W-review-3.md Breakage #2): round 3 navigated AND
    // then dispatched `RESET` — but `RESET` changes `step` (4 → 1) and
    // `draftId` (old → null), so the sync effect re-ran on the very next
    // commit, took its non-flip branch (draftId null) and called
    // `window.history.replaceState`, which per the module invariant
    // dispatches ACTION_RESTORE and DISCARDED the navigation. The fix is to
    // navigate and RETURN: no `RESET`, no `setSavedResult(null)`. The
    // navigation mounts a brand-new `EstimateWizard` from `new/page.tsx`
    // with fresh refs and a fresh `initialWizardState` — a stronger reset
    // than the dispatch — and the success screen stays on screen until that
    // navigation commits instead of flashing an empty wizard on the old URL.
    if (pathname.startsWith("/estimates/drafts/")) {
      router.replace("/estimates/new");
      return;
    }
    setSavedResult(null);
    setSaveError(null);
    setFieldErrors([]);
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
        {canSaveDraft(mode) ? (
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
        ) : (
          // W fix round 2 (item 1): drafts don't apply to the revise flow
          // — see `canSaveDraft`'s doc comment.
          <p className="m-0 text-xs text-muted">
            Drafts aren&apos;t available while revising — Save estimate creates the new version.
          </p>
        )}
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
