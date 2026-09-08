"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import { CATEGORY_LABELS } from "@/lib/jobs/map";
import type { ForecastOverrideRow } from "@/lib/jobs/map";
import { COST_CATEGORIES, type CostCategory } from "@/lib/profitability/types";
import {
  createForecastOverrideAction,
  type ForecastOverrideActionResult,
} from "../../actions";
import { Banner, Button } from "@/components/ui";

// ============================================================
// Lost Boys Demolition — web app — v2 Task 9 (Session 14): owner
// forecast override panel
//
// Client component. Collapsed-by-default <details> disclosure on the job
// detail page (see page.tsx's Session-14 note on the locked section
// order).
//
// UPDATED (Estimate redesign, Session 18, 2026-09-08, plan task A1):
// owner auth is now dormant by default, and createForecastOverrideAction
// is dual-mode — when disabled it falls back to the SAME estimator-picker
// gate every other form in this app uses. So this panel now DOES gate on
// useEstimator(), same as CostEntryForm.tsx / CancelJobPanel.tsx: no pick
// shows the same hint those forms use and disables submit, and the
// picked name is passed through as the action's second argument.
//
// `pickerGate` (fix round 1, same task): defaults to `true` (the dormant-
// mode behavior above). The job-detail server page passes
// `pickerGate={!isOwnerAuthEnabled()}`, so when owner auth is ENABLED
// this becomes `false` and the panel is BYTE-FOR-BYTE its pre-A1 self —
// no hint, submit never disabled by the picker, and the action is called
// with `estimatorName: undefined` (the action's own requireActiveOwner()
// gate ignores the second argument entirely when enabled — see that
// action's doc comment — so passing undefined here changes nothing
// server-side; it only avoids leaking a device-local picker pick that
// has no bearing on the real, session-based owner identity).
//
// Two override kinds share one form: "labor" patches the
// remainingWorkdays × expectedCrewSize × hoursPerDay product the labor
// forecast is built from; "category" patches a single category's
// expectedRemainingCost. Submission shaping lives in the exported pure
// helper buildOverrideSubmission (unit-tested) so the empty-string ->
// undefined convention (never Number("") -> 0 — the Task 6 final-review
// carry, see CostEntryForm.tsx's parseRequiredNumber) is verifiable
// without touching React at all. Numeric validation itself is server-side
// (@/lib/forecasts/validate.ts); this only shapes the payload.
// ============================================================

type OverrideMode = "labor" | "category";

interface OverrideFormStrings {
  remainingWorkdays: string;
  expectedCrewSize: string;
  hoursPerDay: string;
  category: string;
  expectedRemainingCost: string;
  reason: string;
}

/** Form strings → action input. Empty string → undefined (NEVER Number("")
 *  → 0 — the Task 6 final-review carry), so Zod reports missing rather
 *  than silently zeroing. Validation itself lives server-side in
 *  @/lib/forecasts/validate.ts; this only shapes the payload. */
export function buildOverrideSubmission(
  mode: "labor" | "category",
  jobNumber: string,
  form: OverrideFormStrings,
): Record<string, unknown> {
  const num = (v: string): number | undefined => {
    const trimmed = v.trim();
    return trimmed === "" ? undefined : Number(trimmed);
  };
  if (mode === "labor") {
    return {
      kind: "labor",
      jobNumber,
      remainingWorkdays: num(form.remainingWorkdays),
      expectedCrewSize: num(form.expectedCrewSize),
      hoursPerDay: num(form.hoursPerDay),
      reason: form.reason.trim(),
    };
  }
  return {
    kind: "category",
    jobNumber,
    category: form.category === "" ? undefined : form.category,
    expectedRemainingCost: num(form.expectedRemainingCost),
    reason: form.reason.trim(),
  };
}

const deltaCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const currency = deltaCurrency;

/** Signed forecast-profit delta label, or null when either side is
 *  unknown (no snapshotable health before/after). */
export function formatProfitDelta(previous: number | null, next: number | null): string | null {
  if (previous === null || next === null) return null;
  const delta = next - previous;
  const label = deltaCurrency.format(Math.abs(delta));
  if (delta > 0) return `+${label}`;
  if (delta < 0) return `-${label}`;
  return label;
}

const HEALTH_LABELS: Record<string, string> = {
  on_track: "On track",
  watch: "Watch",
  at_risk: "At risk",
};

function formatDenver(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "America/Denver",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** "3 days × 4 crew × 8h" for a labor override; only the fields that are
 *  actually present are rendered — a labor override never sets every
 *  field (see @/lib/forecasts/validate.ts's laborSchema, which requires
 *  all three, so in practice all three ARE present, but this stays
 *  defensive rather than assuming). */
function laborSummary(override: ForecastOverrideRow): string {
  const parts: string[] = [];
  if (override.remaining_workdays !== null) parts.push(`${override.remaining_workdays} days`);
  if (override.expected_crew_size !== null) parts.push(`${override.expected_crew_size} crew`);
  if (override.hours_per_day !== null) parts.push(`${override.hours_per_day}h`);
  return parts.join(" × ");
}

function overrideSummary(override: ForecastOverrideRow): string {
  if (override.category !== null) {
    const label = CATEGORY_LABELS[override.category] ?? override.category;
    return override.expected_remaining_cost !== null
      ? `${label} ETC → ${currency.format(override.expected_remaining_cost)}`
      : label;
  }
  return laborSummary(override);
}

const inputClass =
  "h-11 w-full rounded-[11px] border border-line bg-surface px-3 text-base text-ink";
const textareaClass =
  "w-full rounded-[11px] border border-line bg-surface px-3 py-2 text-base text-ink";
const labelClass = "text-sm font-medium text-ink";

function FieldErrorList({ fieldErrors }: { fieldErrors: string[] }) {
  if (fieldErrors.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1 rounded-token border border-danger bg-danger-soft p-3 text-xs text-danger">
      {fieldErrors.map((err) => (
        <li key={err}>{err}</li>
      ))}
    </ul>
  );
}

interface ForecastOverridePanelProps {
  jobNumber: string;
  current: {
    remainingWorkdays: number | null;
    expectedCrewSize: number | null;
    hoursPerDay: number;
    forecastProfit: number | null;
    health: string | null;
  };
  overrides: ForecastOverrideRow[];
  /** Default `true` (owner-auth-dormant behavior). Pass `false` when owner
   *  auth is enabled — see the module doc comment above. */
  pickerGate?: boolean;
}

const EMPTY_FORM: OverrideFormStrings = {
  remainingWorkdays: "",
  expectedCrewSize: "",
  hoursPerDay: "",
  category: "",
  expectedRemainingCost: "",
  reason: "",
};

export function ForecastOverridePanel({
  jobNumber,
  current,
  overrides,
  pickerGate = true,
}: ForecastOverridePanelProps) {
  const { estimator } = useEstimator();
  const [mode, setMode] = useState<OverrideMode>("labor");
  const [form, setForm] = useState<OverrideFormStrings>(EMPTY_FORM);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [lastResult, setLastResult] = useState<ForecastOverrideActionResult | null>(null);

  function updateField<K extends keyof OverrideFormStrings>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleModeChange(next: OverrideMode) {
    setMode(next);
    setError(null);
    setFieldErrors([]);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors([]);

    if (pickerGate && !estimator) {
      setError("Pick who's estimating first — tap a name up top.");
      return;
    }

    if (!form.reason.trim()) {
      setError("A reason is required.");
      return;
    }

    const input = buildOverrideSubmission(mode, jobNumber, form);

    startTransition(async () => {
      const result = await createForecastOverrideAction(input, pickerGate ? (estimator ?? undefined) : undefined);
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? []);
        return;
      }
      setLastResult(result);
      setForm(EMPTY_FORM);
    });
  }

  const delta = lastResult && lastResult.ok
    ? formatProfitDelta(lastResult.previousForecastProfit, lastResult.newForecastProfit)
    : null;

  return (
    <details className="rounded-token border border-line bg-surface p-3">
      <summary className="cursor-pointer text-sm font-medium text-ink">Override forecast…</summary>

      <div className="mt-3 flex flex-col gap-3">
        <div className="rounded-token border border-line-soft p-2 text-xs text-muted">
          <p>
            Current: {current.remainingWorkdays ?? "—"} remaining workdays × crew of{" "}
            {current.expectedCrewSize ?? "—"} × {current.hoursPerDay}h/day
          </p>
          <p>
            Forecast profit: {current.forecastProfit !== null ? currency.format(current.forecastProfit) : "—"}
            {current.health ? ` · ${HEALTH_LABELS[current.health] ?? current.health}` : ""}
          </p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className={labelClass}>Override type</legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="override-mode"
              value="labor"
              checked={mode === "labor"}
              onChange={() => handleModeChange("labor")}
            />
            <span>Labor (remaining workdays / crew / hours)</span>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="override-mode"
              value="category"
              checked={mode === "category"}
              onChange={() => handleModeChange("category")}
            />
            <span>Category expected-remaining-cost</span>
          </label>
        </fieldset>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {mode === "labor" ? (
            <>
              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Remaining workdays</span>
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={form.remainingWorkdays}
                  onChange={(e) => updateField("remainingWorkdays", e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Expected crew size</span>
                <input
                  type="number"
                  step="1"
                  min="1"
                  value={form.expectedCrewSize}
                  onChange={(e) => updateField("expectedCrewSize", e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Hours per day</span>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={form.hoursPerDay}
                  onChange={(e) => updateField("hoursPerDay", e.target.value)}
                  className={inputClass}
                />
              </label>
            </>
          ) : (
            <>
              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Category</span>
                <select
                  value={form.category}
                  onChange={(e) => updateField("category", e.target.value)}
                  className={inputClass}
                >
                  <option value="">— select —</option>
                  {COST_CATEGORIES.map((c: CostCategory) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Expected remaining cost</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.expectedRemainingCost}
                  onChange={(e) => updateField("expectedRemainingCost", e.target.value)}
                  className={inputClass}
                />
              </label>
            </>
          )}

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>Reason</span>
            <textarea
              value={form.reason}
              onChange={(e) => updateField("reason", e.target.value)}
              rows={2}
              required
              className={textareaClass}
            />
          </label>

          <Button type="submit" size="md" disabled={pending || (pickerGate && !estimator)} className="w-full">
            {pending ? "Saving…" : "Save override"}
          </Button>

          {pickerGate && !estimator ? (
            <p className="text-xs font-medium text-muted">
              Pick who&apos;s estimating first — tap a name up top.
            </p>
          ) : null}

          {error ? (
            <p role="alert" className="text-xs font-medium text-danger">
              {error}
            </p>
          ) : null}

          <FieldErrorList fieldErrors={fieldErrors} />
        </form>

        {lastResult?.ok ? (
          <Banner tone="success" title="Override saved.">
            <p>
              New health: {lastResult.newHealth ? HEALTH_LABELS[lastResult.newHealth] ?? lastResult.newHealth : "—"}
              {lastResult.newConfidence ? ` (${lastResult.newConfidence} confidence)` : ""}
            </p>
            <p>
              Forecast profit delta: {delta ?? "unavailable"}
            </p>
          </Banner>
        ) : null}

        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
            Override history ({overrides.length})
          </h3>
          {overrides.length === 0 ? (
            <p className="text-sm text-muted">No forecast overrides.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {overrides.map((override) => (
                <li
                  key={override.id}
                  className="rounded-token border border-line-soft p-2 text-ink"
                >
                  <p className="font-medium">{overrideSummary(override)}</p>
                  <p className="text-xs text-muted">{override.reason}</p>
                  <p className="text-xs text-muted">
                    {override.created_by_name} · {formatDenver(override.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </details>
  );
}
