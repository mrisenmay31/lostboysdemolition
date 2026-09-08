// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign, Session 18,
// 2026-09-08, plan Task W1 ("Step from `?step=` on first render when
// valid, else 1; `router.replace` keeps `?step=` in sync (and
// `?draft=<id>` once a draft exists)"). PURE — no `next/navigation`
// import here, so this is testable without mounting anything.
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
 * the wizard's first `router.replace` ran, which then re-rendered
 * `new/page.tsx` without it and dropped `ghlIdentity` to `undefined` —
 * a GHL-first estimate would save UNLINKED with no warning. This function
 * takes the CURRENT search string (`useSearchParams().toString()`,
 * no leading `?`) and only ever touches the `step` key, leaving every
 * other param — known or unknown to this module — untouched.
 *
 * Fix round 1 (I1): `draft` is no longer ever written here at all — see
 * `EstimateWizard.tsx`'s doc comment for why `/estimates/new` never reads
 * `?draft=` (only `/estimates/drafts/[id]` does, as a PATH, not a query
 * param), and to be defensive against a value carried over from an older
 * session/bookmark, any existing `draft` key is stripped.
 */
export function mergeStepQuery(currentSearch: string, step: WizardStep): string {
  const params = new URLSearchParams(currentSearch);
  params.set("step", String(step));
  params.delete("draft");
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
