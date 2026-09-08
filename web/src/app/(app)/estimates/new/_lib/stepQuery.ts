// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign, Session 18,
// 2026-09-08, plan Task W1 ("Step from `?step=` on first render when
// valid, else 1; `router.replace` keeps `?step=` in sync (and
// `?draft=<id>` once a draft exists)") — the brief's ORIGINAL wording,
// quoted verbatim; the shipped implementation is stricter than that
// sentence describes. Final fix wave (Session 20, 2026-09-08,
// final-review.md Minor #11): fix round 1's C1 fix (this file, below)
// moved ordinary `?step=` bookkeeping onto `window.history.replaceState`
// — `router.replace` is used for exactly one thing today, the one-time
// `/estimates/new` -> `/estimates/drafts/<id>` navigation
// (`chooseUrlWriter`'s `"navigate"` branch) — see `EstimateWizard.tsx`'s
// module doc comment (the INVARIANT block) for the full reasoning; that
// distinction is the reason this module exists as pure/side-effect-free
// helpers a `useEffect` calls, rather than calling `router.replace`
// itself. PURE — no `next/navigation` import here, so this is testable
// without mounting anything.
// ============================================================

export type WizardStep = 1 | 2 | 3 | 4;

/** Parses the `?step=` search param into a valid `WizardStep`, or `null`
 *  when absent/out of range/unparseable — callers fall back to step 1 on
 *  `null`, per the brief. */
export function parseStepParam(raw: string | null | undefined): WizardStep | null {
  if (raw == null) return null;
  const n = Number(raw);
  return n === 1 || n === 2 || n === 3 || n === 4 ? (n as WizardStep) : null;
}

/**
 * Fix round 1 (adversarial review, C1): merges `step` into the EXISTING
 * search string instead of replacing it wholesale — the earlier
 * `buildStepQuery` (removed this round) built a fresh `URLSearchParams`
 * from scratch, so any OTHER param on the URL (most importantly
 * `?ghlOpportunityId=` on `/estimates/new`) silently vanished the moment
 * the wizard's first `router.replace`-based step sync ran (the mechanism
 * that PRE-DATES this fix — final fix wave, Session 20, 2026-09-08,
 * final-review.md Minor #11: as of this same fix round, ordinary step
 * syncing runs on `window.history.replaceState`, not `router.replace` —
 * see `EstimateWizard.tsx`'s effect and its INVARIANT block; `router.replace`
 * today fires ONLY for the one-time drafts-route flip, never for an
 * ordinary step change), which then re-rendered `new/page.tsx` without
 * it and dropped `ghlIdentity` to `undefined` — a GHL-first estimate
 * would save UNLINKED with no warning. This function takes the CURRENT
 * search string (`useSearchParams().toString()`, no leading `?`) and
 * only ever touches the `step` key (plus, since the final fix wave,
 * `ghlOpportunityId`/`ghlContactId` when the caller opts in — see
 * `opts.stripGhlIdentity` below), leaving every other param — known or
 * unknown to this module — untouched.
 *
 * Fix round 1 (I1): `draft` is no longer ever written here at all — see
 * `EstimateWizard.tsx`'s doc comment for why `/estimates/new` never reads
 * `?draft=` (only `/estimates/drafts/[id]` does, as a PATH, not a query
 * param), and to be defensive against a value carried over from an older
 * session/bookmark, any existing `draft` key is stripped.
 *
 * `opts.stripGhlIdentity` (final fix wave, Session 20, 2026-09-08,
 * final-review.md Minor #9): also deletes `ghlOpportunityId`/
 * `ghlContactId` — `EstimateWizard.tsx`'s sync effect passes `true`
 * exactly when `reducerState.ghlIdentity === null`, which keeps the URL
 * truthful to the wizard's own tracked identity state in both directions:
 * a genuine GHL-first load keeps the params (ghlIdentity stays set for
 * the rest of that mount), while "New estimate" (`RESET`, which already
 * nulls `ghlIdentity` in the reducer) now also strips the stale params
 * from the address bar instead of leaving a link the next Save will not
 * honor.
 */
export function mergeStepQuery(
  currentSearch: string,
  step: WizardStep,
  opts: { stripGhlIdentity?: boolean } = {},
): string {
  const params = new URLSearchParams(currentSearch);
  params.set("step", String(step));
  params.delete("draft");
  if (opts.stripGhlIdentity) {
    params.delete("ghlOpportunityId");
    params.delete("ghlContactId");
  }
  return `?${params.toString()}`;
}

/**
 * W fix 0 (controller ruling, 2026-09-08): resolves the wizard's starting
 * step on first render — a valid `?step=` in the URL always wins (so a
 * shared/bookmarked link keeps working); otherwise falls back to
 * `initialStep` (the caller-supplied starting point — `drafts/[id]/page.tsx`
 * passes the draft's own `current_step` here, per spec §3 "Drafts":
 * "opening one resumes at the saved step on any device"); otherwise 1.
 * `new/page.tsx` and `[id]/revise/page.tsx` both leave `initialStep`
 * unset, so they keep resolving to step 1 exactly as before this fix.
 */
export function resolveInitialStep(
  searchParamStep: string | null | undefined,
  initialStep?: WizardStep,
): WizardStep {
  const fromUrl = parseStepParam(searchParamStep);
  if (fromUrl !== null) return fromUrl;
  return initialStep ?? 1;
}

/** Clamps an arbitrary number (e.g. `estimate_drafts.current_step`, a
 *  plain `int` column with no DB-level 1–4 constraint) into a valid
 *  `WizardStep` — a non-finite value clamps to 1 rather than propagating
 *  `NaN` into the wizard's step machinery. */
export function clampStep(n: number): WizardStep {
  if (!Number.isFinite(n)) return 1;
  const rounded = Math.round(n);
  return Math.min(4, Math.max(1, rounded)) as WizardStep;
}

/**
 * W fix round 2 (2026-09-08, item 1): drafts belong to a single-version
 * `estimate_drafts` row with no `mode`/`parentId` of its own — resuming
 * one ALWAYS re-enters via `mode="create"` (`drafts/[id]/page.tsx`), so a
 * draft saved while revising an existing estimate chain would resume as
 * a brand-new v1, leaving the real parent never superseded and risking a
 * second GHL opportunity. Ruling: drafts are a `mode==="create"`-only
 * concept. `EstimateWizard` uses this to hide "Save as draft" entirely in
 * revise mode and to make `handleSaveDraft` a guaranteed no-op there,
 * rather than relying on the UI omission alone.
 */
export function canSaveDraft(mode: "create" | "revise"): boolean {
  return mode === "create";
}

/**
 * W fix round 4 (2026-09-08, task-W-review-3.md Breakage #1) — the URL-writer
 * decision, extracted so the branch that used to live inline in
 * `EstimateWizard.tsx`'s sync effect is testable without jsdom.
 *
 * `"navigate"` — the wizard is on `/estimates/new` (or any non-drafts path)
 * in create mode and a draft id now exists, so the address the browser is
 * showing is WRONG for the state the wizard is in: the one-time draft-route
 * flip is owed. The caller fires `router.replace('/estimates/drafts/<id>?step=<n>')`.
 * This is deliberately re-decided on EVERY step/draftId change while the
 * condition holds — including renders that land while an earlier
 * `router.replace` is still in flight (the drafts route is `force-dynamic`,
 * so that window is a full server render). Next's action queue treats a
 * second ACTION_NAVIGATE as last-wins — it discards the earlier pending
 * navigation and runs the newer one (`next/dist/client/components/app-router-instance.js:147-153`)
 * — so the newer replace simply carries the newer `?step=` into the remount.
 * The alternative (a `flippedRef` that falls through to
 * `window.history.replaceState` during that window) is what round 3 shipped
 * and it CANCELS the flip outright; see `EstimateWizard.tsx`'s invariant.
 *
 * `"sync"` — ordinary `?step=` bookkeeping via `window.history.replaceState`
 * on a path that already matches the route the wizard is mounted on: a
 * resumed draft (`/estimates/drafts/<id>`), revise mode (which can never own
 * a draft id — see `canSaveDraft`), and `/estimates/new` before any draft
 * save. In all three there is no navigation of this component's own making
 * that a `replaceState`-triggered ACTION_RESTORE could discard.
 *
 * There is deliberately NO third "write nothing" outcome: under the ruling
 * every render either owes the flip or owes a step sync, and a variant no
 * branch can return would be dead code.
 */
export type UrlWriter = "navigate" | "sync";

export function chooseUrlWriter(input: {
  mode: "create" | "revise";
  draftId: string | null;
  pathname: string;
}): UrlWriter {
  const flipOwed =
    canSaveDraft(input.mode) &&
    input.draftId !== null &&
    input.draftId !== "" &&
    !input.pathname.startsWith("/estimates/drafts/");
  return flipOwed ? "navigate" : "sync";
}
