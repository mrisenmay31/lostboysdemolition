"use client";

import { useState, useTransition, type MouseEvent } from "react";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import { discardDraftAction } from "../../actions";

interface DraftDiscardButtonProps {
  draftId: string;
}

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task P1; spec §3 "Drafts").
 *
 * File-placement note: this lane owns exactly `estimates/page.tsx`,
 * `estimates/[id]/page.tsx`, and `estimates/[id]/_components/*` — nothing
 * under `estimates/_components/*` (a sibling lane's file). This component
 * is used ONLY by the top-level estimates LIST page (`../../page.tsx`),
 * not by anything under `[id]`, but it must live in a file this lane owns
 * and it needs its own module (see below) — `[id]/_components/` is the
 * only such location, so that's where it is. A plain cross-route import
 * (`../../[id]/_components/DraftDiscardButton` from `page.tsx`) is
 * ordinary Next.js/TypeScript module resolution; nothing about App
 * Router routing requires component files to live under the segment that
 * renders them.
 *
 * Needs its own "use client" file because reading `useEstimator()` (a
 * client hook backed by localStorage) requires a client boundary, while
 * the list page itself must stay a server component — it awaits
 * `listEstimates`/`listDrafts` directly.
 *
 * Two-tap inline confirm, per the brief ("no `window.confirm`"): the
 * first tap swaps the quiet "Discard" text for an explicit
 * "Discard? Yes" / "Cancel" pair; only the second tap calls
 * `discardDraftAction`. Drafts are TEAM-SHARED (see drafts.ts's module
 * doc comment) — the picker name is required only as RPC attribution,
 * never as an ownership check, matching every other mutating control in
 * this app.
 */
export function DraftDiscardButton({ draftId }: DraftDiscardButtonProps) {
  const { estimator } = useEstimator();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function stop(e: MouseEvent) {
    // The card this button sits in also wraps a <Link> for "tap to
    // resume" — this control is a sibling of that link, not nested
    // inside it, so stopPropagation isn't strictly required for
    // correctness, but it's cheap insurance against a future layout
    // change accidentally nesting the two.
    e.preventDefault();
    e.stopPropagation();
  }

  function handleFirstTap(e: MouseEvent) {
    stop(e);
    setError(null);
    setConfirming(true);
  }

  function handleCancel(e: MouseEvent) {
    stop(e);
    setConfirming(false);
    setError(null);
  }

  function handleConfirm(e: MouseEvent) {
    stop(e);
    setError(null);
    if (!estimator) {
      setError("Pick who's estimating first.");
      return;
    }
    startTransition(async () => {
      const result = await discardDraftAction(draftId, estimator);
      if (!result.ok) {
        setError(result.error);
        setConfirming(false);
      }
    });
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={pending}
          className="h-8 shrink-0 rounded-full border border-danger px-3 text-xs font-bold text-danger disabled:opacity-60"
        >
          {pending ? "Discarding…" : "Discard? Yes"}
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={pending}
          className="h-8 shrink-0 rounded-full px-2 text-xs font-semibold text-muted disabled:opacity-60"
        >
          Cancel
        </button>
        {error ? (
          <span role="alert" className="text-xs font-semibold text-danger">
            {error}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleFirstTap}
      className="h-8 shrink-0 rounded-full px-3 text-xs font-semibold text-muted transition-colors hover:text-danger"
    >
      Discard
    </button>
  );
}

export default DraftDiscardButton;
