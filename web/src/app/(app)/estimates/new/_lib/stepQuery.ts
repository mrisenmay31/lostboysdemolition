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

/** Builds the `?step=&draft=` query string the wizard keeps the URL in
 *  sync with via `router.replace`. `draftId` is omitted entirely until a
 *  draft exists — an explicit `?draft=` key with an empty value would be
 *  a confusing thing to see in a shared URL. */
export function buildStepQuery(step: WizardStep, draftId: string | null): string {
  const params = new URLSearchParams();
  params.set("step", String(step));
  if (draftId) params.set("draft", draftId);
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
