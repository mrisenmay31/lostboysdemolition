"use client";

import { useState, useTransition } from "react";
import { Button, Card } from "@/components/ui";
import type { GhlPushStateRow } from "@/lib/estimates/types";
import { pushEstimateAction } from "../../actions";

interface PushPanelProps {
  estimateId: string;
  isPathB: boolean;
  hasClientEmail: boolean;
  hasClientPhone: boolean;
  pushState: GhlPushStateRow | null;
}

function formatTimestamp(value: string | null): string {
  if (!value) return "never";
  return new Date(value).toLocaleString();
}

const DOC_LABEL: Record<string, string> = {
  ok: "sent",
  skipped_path_b: "skipped (Path B — record only)",
  skipped_missing_contact: "skipped (missing client email/phone)",
  not_configured: "skipped (GHL estimates not configured for this account)",
  error: "error",
};

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task P2 — restyle only; props/actions/logic, including
 * `formatTimestamp`'s exact display format, unchanged from the
 * pre-redesign component).
 *
 * GHL push status + Push/Retry (Task 11b binding carry #6). Reads the
 * persisted `ghl_push_state` row for the durable status (survives a page
 * reload); the button calls `pushEstimateAction` (a plain server action —
 * no auth, but the action validates estimateId — see actions.ts) and
 * shows THIS RUN's PushResult as an ephemeral banner, since PushResult
 * carries more granular per-target detail (e.g. which specific reason a
 * doc was skipped for) than the persisted row alone.
 *
 * No local mirror of `pushState` is kept — the prop is rendered directly.
 * `pushEstimateAction` calls `revalidatePath` on success, and Next
 * refreshes this route's server-rendered props as part of the same
 * transition (`startTransition` below), so the persisted section updates
 * on its own without this component trying to guess the new row shape.
 *
 * Retry = the exact same call as Push — pushEstimateToGhl's targets are
 * each independently idempotent (attach-or-create / update-or-replace),
 * so re-running is always safe (see push.ts's module doc comment).
 */
export function PushPanel({
  estimateId,
  isPathB,
  hasClientEmail,
  hasClientPhone,
  pushState,
}: PushPanelProps) {
  const [pending, startTransition] = useTransition();
  const [lastRunError, setLastRunError] = useState<string | null>(null);
  const [lastRunSummary, setLastRunSummary] = useState<string | null>(null);

  const hasPushedBefore = pushState?.fields_pushed_at != null;

  function handlePush() {
    setLastRunError(null);
    setLastRunSummary(null);
    startTransition(async () => {
      const result = await pushEstimateAction(estimateId);
      if (!result.ok) {
        setLastRunError(result.error);
        return;
      }
      const { fields, doc, errors } = result.result;
      setLastRunSummary(
        `Fields: ${fields === "ok" ? "pushed" : "error"} · Doc: ${DOC_LABEL[doc] ?? doc}`,
      );
      if (errors?.fields || errors?.doc) {
        setLastRunError([errors.fields, errors.doc].filter(Boolean).join(" — "));
      }
    });
  }

  return (
    <Card title="GHL push">
      {isPathB ? (
        <p className="m-0 text-xs text-muted">
          Record-only (Path B) — pricing fields still push to the GHL opportunity, but no
          customer-facing proposal doc is created.
        </p>
      ) : null}
      {!hasClientEmail || !hasClientPhone ? (
        <p className="m-0 text-xs text-warning">
          Missing client email/phone — the proposal doc will be skipped until both are on file.
        </p>
      ) : null}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted">
        <dt>Fields pushed</dt>
        <dd className="m-0">{formatTimestamp(pushState?.fields_pushed_at ?? null)}</dd>
        <dt>Doc pushed</dt>
        <dd className="m-0">{formatTimestamp(pushState?.doc_pushed_at ?? null)}</dd>
        <dt>Attempts</dt>
        <dd className="m-0">{pushState?.attempts ?? 0}</dd>
        {pushState?.last_error ? (
          <>
            <dt className="text-danger">Last error</dt>
            <dd className="m-0 text-danger">{pushState.last_error}</dd>
          </>
        ) : null}
      </dl>

      {lastRunSummary ? (
        <p className="m-0 text-xs font-semibold text-ink">{lastRunSummary}</p>
      ) : null}
      {lastRunError ? (
        <p role="alert" className="m-0 text-xs font-semibold text-danger">
          {lastRunError}
        </p>
      ) : null}

      <Button variant="secondary" size="md" onClick={handlePush} disabled={pending} className="w-fit">
        {pending ? "Pushing…" : hasPushedBefore ? "Retry push" : "Push to GHL"}
      </Button>
    </Card>
  );
}
