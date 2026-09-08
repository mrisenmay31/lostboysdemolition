"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import type {
  OpenScheduleException,
  ResolvedException,
  ResolveExceptionResolution,
} from "@/lib/jobs/exceptionActions";
import type {
  ResolveExceptionActionInput,
  ResolveExceptionActionResult,
} from "../actions";
import { Banner, Button } from "@/components/ui";

// ------------------------------------------------------------
// ResolveExceptionActionInput/Result now live in ../actions.ts (v2 Task
// 6, Lane D) alongside the server action itself, since that action moved
// out of page.tsx's inline definition into the shared jobs/actions.ts
// module. This form imports them back as types only — same
// type-only-import-into-a-Client-Component pattern as before, just
// sourced from actions.ts instead of page.tsx.
// ------------------------------------------------------------

interface ResolveExceptionFormProps {
  exception: OpenScheduleException;
  resolveExceptionAction: (
    input: ResolveExceptionActionInput,
    estimatorName: string,
  ) => Promise<ResolveExceptionActionResult>;
}

const RESOLUTIONS: Array<{
  value: ResolveExceptionResolution;
  label: string;
  explanation: string;
}> = [
  {
    value: "reschedule",
    label: "Reschedule",
    explanation: "Pick a new schedule window — the app recreates the calendar event.",
  },
  {
    value: "postponed",
    label: "Postponed",
    explanation: "Unschedules the job and returns GHL to Quote Accepted.",
  },
  {
    value: "closed_lost",
    label: "Closed lost",
    explanation: "Unschedules the job and moves GHL to Closed Lost (Declined).",
  },
  {
    value: "dismiss",
    label: "Dismiss",
    explanation: "Keeps the same dates and recreates the calendar event as scheduled.",
  },
];

/**
 * Resolve form for one open schedule exception (Phase 1, v2 Task 5B
 * Step 2, Lane W). Same "use client" pattern as
 * estimates/[id]/schedule/ScheduleEstimateForm.tsx: owns its own form
 * state, calls one server action on submit, surfaces that action's
 * error via `role="alert"`. One instance renders per card on the
 * `/jobs/exceptions` list — `exception.id` is what actually identifies
 * which row is being resolved (see exceptionActions.ts's module header:
 * a job can hold two open exceptions at once, so `job_number` alone
 * would be ambiguous).
 *
 * No pricing rendered anywhere in this form — only the resolution
 * choice, its one-line consequence, optional reschedule dates, and a
 * required reason.
 */
export function ResolveExceptionForm({
  exception,
  resolveExceptionAction,
}: ResolveExceptionFormProps) {
  const router = useRouter();
  const { estimator } = useEstimator();

  const [resolution, setResolution] = useState<ResolveExceptionResolution>("reschedule");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolved, setResolved] = useState<ResolvedException | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!estimator) {
      setError("Pick who's estimating first — tap a name up top.");
      return;
    }
    if (!reason.trim()) {
      setError("A reason is required.");
      return;
    }
    if (resolution === "reschedule" && (!startDate || !endDate)) {
      setError("Start date and end date are required for reschedule.");
      return;
    }

    setPending(true);
    try {
      const result = await resolveExceptionAction(
        {
          exceptionId: exception.id,
          resolution,
          reason,
          ...(resolution === "reschedule" ? { startDate, endDate } : {}),
        },
        estimator,
      );

      if (!result.ok) {
        // Fix round 1, review finding #1: `result.error` arrives already
        // mapped to a human-readable message — page.tsx's server action
        // runs it through @/lib/jobs/exceptionActions.ts's
        // friendlyResolveErrorMessage before returning (that mapping
        // can't live here: it's exported from the "server-only"
        // exceptionActions.ts module, and a Client Component importing a
        // VALUE — not just a type — from a server-only module fails the
        // Next.js build). `not_open` is the operationally important
        // case: it means someone else already resolved this exact row
        // between page load and this submit, so the on-screen list is
        // stale — router.refresh() re-fetches it (page.tsx is
        // force-dynamic, so this pulls a fresh listOpenScheduleExceptions()
        // read) rather than leaving a dead form on screen.
        setError(result.error);
        if (result.code === "not_open") {
          router.refresh();
        }
        return;
      }
      setResolved(result.result);
    } finally {
      setPending(false);
    }
  }

  if (resolved) {
    return (
      <Banner tone="success" title={`Resolved as ${resolved.resolution.replace("_", " ")}.`} />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-ink">Resolution</legend>
        {RESOLUTIONS.map((option) => (
          <label key={option.value} className="flex items-start gap-2 text-sm text-ink">
            <input
              type="radio"
              name={`resolution-${exception.id}`}
              value={option.value}
              checked={resolution === option.value}
              onChange={() => setResolution(option.value)}
              className="mt-1"
            />
            <span className="flex flex-col">
              <span className="font-medium">{option.label}</span>
              <span className="text-xs text-muted">
                {option.explanation}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      {resolution === "reschedule" ? (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink">
              Start date{" "}
              <span className="text-xs font-normal text-muted">
                (all day)
              </span>
            </span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-11 w-full rounded-[11px] border border-line bg-surface px-3 text-base text-ink"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink">
              End date{" "}
              <span className="text-xs font-normal text-muted">
                (all day, inclusive)
              </span>
            </span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-11 w-full rounded-[11px] border border-line bg-surface px-3 text-base text-ink"
            />
          </label>
        </div>
      ) : null}

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink">Reason</span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          className="w-full rounded-[11px] border border-line bg-surface px-3 py-2 text-base text-ink"
        />
      </label>

      <Button type="submit" size="md" disabled={pending} className="w-full">
        {pending ? "Resolving…" : "Resolve"}
      </Button>

      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </form>
  );
}
