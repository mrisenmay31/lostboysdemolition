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
