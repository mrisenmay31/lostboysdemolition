// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign, Session 18,
// 2026-09-08, plan Task W1 ("Next: <next step name>") / spec §3. PURE —
// the footer's primary-button label and the missing-field hint text
// (`stepIsComplete().missing`, from `wizard.ts`), both extracted so
// they're unit-testable without jsdom.
// ============================================================

export const STEP_NAMES = ["Job", "Client", "Financial", "Review"] as const;

/** The footer's primary button label for steps 1–3 ("Next: <next step>");
 *  step 4 has its own dedicated Save actions (see ReviewStep), so this is
 *  typed to exclude it — callers gate on `step < 4` first. */
export function nextStepLabel(step: 1 | 2 | 3): string {
  return `Next: ${STEP_NAMES[step]}`;
}

/** Human labels for `stepIsComplete()`'s `missing` field-key array — shown
 *  as the disabled Next button's hint. An unrecognized key (should never
 *  happen; `wizard.ts` only ever emits the keys below) passes through
 *  unchanged rather than vanishing, matching `format.ts`'s
 *  never-fabricate convention. */
const MISSING_FIELD_LABELS: Record<string, string> = {
  jobName: "Job name",
  clientName: "Client name",
  totalJobHoursRaw: "Total labor hours",
  dumpCountRaw: "Dumps",
  markupPct: "Profit margin",
  quoteReason: "A reason for the price change",
};

/** Joins one or more missing-field keys into the hint text shown next to
 *  a disabled Next/Save button, e.g. "Total labor hours, Dumps". Empty
 *  input yields an empty string (the caller should not be showing a hint
 *  at all in that case — the step IS complete). */
export function describeMissing(missing: readonly string[]): string {
  return missing.map((key) => MISSING_FIELD_LABELS[key] ?? key).join(", ");
}
