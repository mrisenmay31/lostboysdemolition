"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { useEstimator } from "@/app/(app)/EstimatorChip";
import { discardDraftAction } from "../../actions";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08. The small client boundary `drafts/[id]/page.tsx`'s
 * unparseable-draft fallback needs — `discardDraftAction` requires the
 * picker name, so this can't be a plain server-rendered link.
 */
export function DiscardDraftButton({ draftId }: { draftId: string }) {
  const router = useRouter();
  const { estimator } = useEstimator();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleDiscard() {
    if (!estimator) {
      setError("Pick who's estimating first.");
      return;
    }
    startTransition(async () => {
      const result = await discardDraftAction(draftId, estimator);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push("/estimates");
    });
  }

  return (
    <div className="flex-1">
      <Button variant="danger" className="w-full" disabled={pending} onClick={handleDiscard}>
        Discard draft
      </Button>
      {error ? <p className="mt-1 text-xs font-semibold text-danger">{error}</p> : null}
    </div>
  );
}

export default DiscardDraftButton;
