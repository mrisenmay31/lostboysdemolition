"use client";

import { useState, useTransition } from "react";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import { Button, Card } from "@/components/ui";
import {
  LIFECYCLE_ACTION_STATUSES,
  statusLabel,
  type LifecycleActionStatus,
} from "@/lib/estimates/lifecycle";
import type { EstimateStatus } from "@/lib/estimates/types";
import { updateStatusAction } from "../../actions";

interface StatusActionsProps {
  estimateId: string;
  currentStatus: EstimateStatus;
}

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task P2 — restyle only; props/actions/logic unchanged from the
 * pre-redesign component).
 *
 * Sent / Accepted / Declined buttons — the ONLY 3 statuses the detail
 * page ever offers as a button (Task 11b binding carry #2:
 * `updateStatusAction` itself still accepts any of the 6 DB values —
 * 'superseded'/'historical' are system-managed and 'draft' is a row's own
 * creation state, none of them a button should set — LIFECYCLE_ACTION_STATUSES
 * is the single place that narrowing lives, see its doc comment).
 */
export function StatusActions({ estimateId, currentStatus }: StatusActionsProps) {
  const { estimator } = useEstimator();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSetStatus(status: LifecycleActionStatus) {
    setError(null);
    if (!estimator) {
      setError("Pick who's estimating first — tap a name up top.");
      return;
    }
    startTransition(async () => {
      const result = await updateStatusAction(estimateId, status, estimator);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <Card title="Status">
      <div className="flex gap-2">
        {LIFECYCLE_ACTION_STATUSES.map((status) => {
          const isCurrent = status === currentStatus;
          return (
            <Button
              key={status}
              variant={isCurrent ? "primary" : "secondary"}
              size="md"
              disabled={pending || isCurrent}
              onClick={() => handleSetStatus(status)}
              className="flex-1"
            >
              {statusLabel(status)}
            </Button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="m-0 text-xs font-semibold text-danger">
          {error}
        </p>
      ) : null}
    </Card>
  );
}
