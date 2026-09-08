"use client";

import Link from "next/link";
import { Banner, Button } from "@/components/ui";
import { currency, pct1 } from "@/lib/format";
import type { SavedEstimateResult } from "../_steps/ReviewStep";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08, plan Task W3 ("on success render a success screen (estimate
 * number, quoted/total, buttons: View estimate → /estimates/<id>, New
 * estimate) — mirror the old builder's success pattern"). Replaces the
 * ENTIRE wizard shell (no Stepper, no footer) — same as the pre-redesign
 * `EstimateBuilder.tsx`'s `if (saved) {...}` branch.
 *
 * `onNewEstimate` is only ever passed (and only ever rendered) in "create"
 * mode — same rule the old builder's `resetForm` doc comment states: a
 * revise chain's success screen links back to the estimate/list instead,
 * since reviving it a second time needs a fresh `parentId` this component
 * doesn't have.
 */
export interface SuccessScreenProps {
  mode: "create" | "revise";
  result: SavedEstimateResult;
  onNewEstimate?: () => void;
}

export function SuccessScreen({ mode, result, onNewEstimate }: SuccessScreenProps) {
  const { estimate, pushWarning, linkWarning, draftWarning } = result;
  const displayPrice = estimate.quoted_price ?? estimate.total_bid;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 p-4">
      <h1 className="m-0 text-xl font-bold">
        {mode === "revise" ? "Estimate revised" : "Estimate saved"}
      </h1>
      <p className="m-0 text-sm text-muted">
        Estimate #{estimate.estimate_number} v{estimate.version} for{" "}
        {estimate.client_name ?? "—"}.
        {mode === "revise" ? " The previous version is now superseded." : ""}
      </p>

      <div className="rounded-token border border-line bg-surface p-4">
        <p className="m-0 text-2xl font-extrabold tabular-nums">{currency(displayPrice)}</p>
        <p className="m-0 text-sm text-muted">
          {pct1(estimate.true_margin_pct)} true margin
          {estimate.quoted_price !== null ? ` · calculated ${currency(estimate.total_bid)}` : ""}
        </p>
      </div>

      {pushWarning ? (
        <Banner tone="warning" title="Save succeeded, but the GHL push failed">
          {pushWarning}
        </Banner>
      ) : null}
      {linkWarning ? (
        <Banner tone="warning" title="Note">
          {linkWarning}
        </Banner>
      ) : null}
      {draftWarning ? (
        <Banner tone="warning" title="Note">
          {draftWarning}
        </Banner>
      ) : null}

      <div className="flex gap-3">
        <Link
          href={`/estimates/${estimate.id}`}
          className="flex h-[50px] flex-1 items-center justify-center rounded-[12px] border border-accent bg-accent text-[15px] font-bold text-white"
        >
          View estimate
        </Link>
        {mode === "create" && onNewEstimate ? (
          <Button variant="secondary" className="flex-1" onClick={onNewEstimate}>
            New estimate
          </Button>
        ) : (
          <Link
            href="/estimates"
            className="flex h-[50px] flex-1 items-center justify-center rounded-[12px] border border-line bg-surface text-[15px] font-bold text-ink"
          >
            Back to list
          </Link>
        )}
      </div>
    </div>
  );
}

export default SuccessScreen;
