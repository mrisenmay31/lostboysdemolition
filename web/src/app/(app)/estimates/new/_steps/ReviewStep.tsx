"use client";

import { useState } from "react";
import { computeEstimate } from "@/lib/pricing";
import type { RatesConfig } from "@/lib/rates";
import { Banner, Button, Card, TotalBand } from "@/components/ui";
import { pct1 } from "@/lib/format";
import {
  stepIsComplete,
  wizardStateToEstimateDraft,
  type WizardState,
} from "@/lib/estimates/wizard";
import { parseNonNegativeDecimal } from "@/lib/estimates/builderLogic";
import type { EstimateRow } from "@/lib/estimates/types";
import { createEstimateAction, newVersionAction, pushEstimateAction } from "../../actions";
import type { GhlFirstIdentity } from "../../actions";
import { wizardStateToEstimateInputs } from "../_lib/estimateInputs";
import { describeMissing } from "../_lib/stepLabels";
import { LinePriceTable } from "../_components/LinePriceTable";
import { QuoteReasonChips } from "../_components/QuoteReasonChips";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08, spec §3 Step 4. The Total-bid band (quote-aware) + the
 * customer document (`LinePriceTable`) + the required reason chips when
 * an override is active + Record-only switch + internal summary + the
 * three save actions. Success is a WIZARD-level concern (`onSaved`) —
 * `EstimateWizard.tsx` swaps in a dedicated success screen, mirroring the
 * old builder's pattern of replacing the whole shell, not just this step.
 */
export interface SavedEstimateResult {
  estimate: EstimateRow;
  pushWarning?: string;
  linkWarning?: string;
  draftWarning?: string;
}

export interface ReviewStepProps {
  state: WizardState;
  ratesConfig: RatesConfig;
  estimator: string | null;
  mode: "create" | "revise";
  parentId?: string;
  draftId: string | null;
  ghlIdentity?: GhlFirstIdentity | null;
  patch: (partial: Partial<WizardState>) => void;
  onEditLine: (index: number, price: number) => void;
  onSaved: (result: SavedEstimateResult) => void;
}

export function ReviewStep({
  state,
  ratesConfig,
  estimator,
  mode,
  parentId,
  draftId,
  ghlIdentity,
  patch,
  onEditLine,
  onSaved,
}: ReviewStepProps) {
  const [savingKind, setSavingKind] = useState<"send" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);

  const outputs = computeEstimate(wizardStateToEstimateInputs(state), ratesConfig.rates);
  const jobSpecificCosts = wizardStateToEstimateInputs(state).jobSpecificCosts;
  const hours = parseNonNegativeDecimal(state.totalJobHoursRaw);
  const loads = parseNonNegativeDecimal(state.dumpCountRaw);

  async function handleSave(push: boolean) {
    setError(null);
    setFieldErrors([]);

    if (!estimator) {
      setError("Pick who's estimating first.");
      return;
    }
    const check = stepIsComplete(4, state);
    if (!check.ok) {
      setError(`Missing: ${describeMissing(check.missing)}`);
      return;
    }

    setSavingKind(push ? "send" : "save");
    const draft = wizardStateToEstimateDraft(state);
    try {
      const result =
        mode === "revise" && parentId
          ? await newVersionAction(parentId, draft, estimator, draftId ?? undefined)
          : await createEstimateAction(draft, estimator, ghlIdentity ?? undefined, draftId ?? undefined);

      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? []);
        return;
      }

      let pushWarning: string | undefined;
      if (push) {
        const pushResult = await pushEstimateAction(result.estimate.id);
        if (!pushResult.ok) pushWarning = pushResult.error;
      }

      onSaved({
        estimate: result.estimate,
        ...(pushWarning ? { pushWarning } : {}),
        ...(result.linkWarning ? { linkWarning: result.linkWarning } : {}),
        ...(result.draftWarning ? { draftWarning: result.draftWarning } : {}),
      });
    } finally {
      setSavingKind(null);
    }
  }

  return (
    <div className="grid gap-3">
      <TotalBand
        total={outputs.totalBid}
        trueMarginPct={outputs.trueMarginPct}
        hours={outputs.effectiveHours}
        loads={loads}
        quotedPrice={state.quotedPrice}
        breakdown={{
          labor: outputs.laborCost,
          dumpFees: outputs.dumpFees,
          otherJobCosts: jobSpecificCosts,
          overhead: outputs.overhead,
          profit: outputs.profit,
          ccFee: outputs.ccFee,
          total: outputs.totalBid,
        }}
      />

      <LinePriceTable
        jobName={state.jobName}
        jobAddress={state.jobAddress}
        clientName={state.clientName}
        clientBusinessName={state.clientBusinessName}
        isContractor={state.clientType === "Contractor"}
        jobDetails={state.jobDetails}
        scopeLines={state.scopeLines}
        calculatedBid={outputs.totalBid}
        quotedPrice={state.quotedPrice}
        onEditLine={onEditLine}
      />

      {state.quotedPrice !== null ? (
        <Card title="Reason for the price change">
          <QuoteReasonChips
            quoteReasonChip={state.quoteReasonChip}
            quoteReasonText={state.quoteReasonText}
            onChangeChip={(chip) => patch({ quoteReasonChip: chip })}
            onChangeText={(text) => patch({ quoteReasonText: text })}
          />
        </Card>
      ) : null}

      <Card>
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold">Record only</span>
          <input
            type="checkbox"
            checked={state.isPathB}
            onChange={(e) => patch({ isPathB: e.target.checked })}
            className="h-5 w-5"
          />
        </label>
        <p className="m-0 text-xs text-muted">
          No proposal is sent to the customer — the job is invoiced at completion, and this
          estimate exists as the internal profitability baseline.
        </p>
      </Card>

      <Card title="Internal summary">
        <div className="grid gap-1.5 text-[13px]">
          <div className="flex justify-between gap-3">
            <span className="text-muted">Estimator</span>
            <b className="text-right font-semibold">{estimator ?? "—"}</b>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-muted">Job type</span>
            <b className="text-right font-semibold">{state.jobType ?? "—"}</b>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-muted">Hours · loads</span>
            <b className="text-right font-semibold tabular-nums">
              {hours} hrs · {loads} loads
            </b>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-muted">Profit margin</span>
            <b className="text-right font-semibold tabular-nums">
              {state.markupPct}% (true {pct1(outputs.trueMarginPct)})
            </b>
          </div>
        </div>
      </Card>

      {error ? (
        <Banner tone="danger" title={error}>
          {fieldErrors.length > 0 ? (
            <ul className="m-0 pl-4">
              {fieldErrors.map((fe) => (
                <li key={fe}>{fe}</li>
              ))}
            </ul>
          ) : null}
        </Banner>
      ) : null}

      <div className="grid gap-2">
        {!state.isPathB ? (
          <Button variant="primary" disabled={savingKind !== null} onClick={() => handleSave(true)}>
            {savingKind === "send" ? "Saving…" : "Save and send to GHL"}
          </Button>
        ) : null}
        <Button variant="secondary" disabled={savingKind !== null} onClick={() => handleSave(false)}>
          {savingKind === "save" ? "Saving…" : "Save estimate"}
        </Button>
      </div>
    </div>
  );
}

export default ReviewStep;
