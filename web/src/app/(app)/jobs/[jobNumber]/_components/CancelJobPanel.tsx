"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import { cancelScheduledJobAction } from "../../actions";
import type { CancelJobErrorCode } from "@/lib/jobs/scheduleActions";
import { Banner, Button, Textarea } from "@/components/ui";

// ============================================================
// Lost Boys Demolition — web app — v2 Task 6 Lane C: job detail
//
// Client component. Collapsed "Cancel / postpone…" disclosure for an
// already-scheduled job (rendered only for status_v2 "scheduled" or
// "in_progress" — see page.tsx). Mirrors ResolveExceptionForm.tsx's
// structure (pending state, error rendering, router.refresh() on
// success) while calling @/app/(app)/jobs/actions.ts's
// cancelScheduledJobAction, a DIFFERENT server action against a DIFFERENT
// RPC (`cancel_scheduled_job`, via @/lib/jobs/scheduleActions.ts).
//
// `CancelJobErrorCode` is imported `import type` only — scheduleActions.ts
// is "server-only", and a Client Component importing a VALUE (not just a
// type) from a server-only module breaks the Next.js build (the same
// precedent ResolveExceptionForm.tsx's own doc comment cites for
// exceptionActions.ts).
// ============================================================

interface CancelJobPanelProps {
  jobNumber: string;
}

type Resolution = "postponed" | "closed_lost";

const RESOLUTIONS: Array<{ value: Resolution; label: string }> = [
  {
    value: "postponed",
    label: "Postpone — client will reschedule (returns to Quote Accepted)",
  },
  {
    value: "closed_lost",
    label: "Closed lost — work is not happening",
  },
];

/** `not_cancellable` gets the brief's fixed friendly message (the job's
 *  status moved between page load and submit); every other code falls
 *  through to the RPC's own message — same "expected codes get a
 *  friendly override, everything else shows verbatim" convention as
 *  @/lib/jobs/exceptionActions.ts's friendlyResolveErrorMessage. */
function friendlyCancelErrorMessage(
  code: CancelJobErrorCode | undefined,
  rawMessage: string,
): string {
  if (code === "not_cancellable") return "This job's status changed — refresh.";
  return rawMessage;
}

export function CancelJobPanel({ jobNumber }: CancelJobPanelProps) {
  const router = useRouter();
  const { estimator } = useEstimator();

  const [resolution, setResolution] = useState<Resolution>("postponed");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Resolution | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!estimator) {
      setError("Pick who's estimating first.");
      return;
    }
    if (!reason.trim()) {
      setError("A reason is required.");
      return;
    }

    setPending(true);
    try {
      const result = await cancelScheduledJobAction(
        { jobNumber, resolution, reason },
        estimator,
      );
      if (!result.ok) {
        setError(friendlyCancelErrorMessage(result.code, result.error));
        return;
      }
      setDone(resolution);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <Banner
        tone="success"
        title={done === "postponed" ? "Job postponed." : "Job marked closed lost."}
      />
    );
  }

  return (
    <details className="rounded-token border border-danger p-3">
      <summary className="cursor-pointer text-sm font-medium text-danger">
        Cancel / postpone…
      </summary>

      <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3">
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-ink">Resolution</legend>
          {RESOLUTIONS.map((option) => (
            <label key={option.value} className="flex items-start gap-2 text-sm text-ink">
              <input
                type="radio"
                name="cancel-resolution"
                value={option.value}
                checked={resolution === option.value}
                onChange={() => setResolution(option.value)}
                className="mt-1"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink">Reason</span>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            required
          />
        </label>

        <Button type="submit" variant="danger" disabled={pending || !estimator} className="w-full">
          {pending ? "Submitting…" : "Submit"}
        </Button>

        {!estimator ? (
          <p className="text-xs text-muted">
            Pick who&apos;s estimating first.
          </p>
        ) : null}

        {error ? (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}
      </form>
    </details>
  );
}
