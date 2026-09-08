"use client";

import { computeEstimate } from "@/lib/pricing";
import type { RatesConfig } from "@/lib/rates";
import { Banner, Button, Card, TotalBand } from "@/components/ui";
import { pct1 } from "@/lib/format";
import type { WizardState } from "@/lib/estimates/wizard";
import { parseNonNegativeDecimal } from "@/lib/estimates/builderLogic";
import type { EstimateRow } from "@/lib/estimates/types";
import { wizardStateToEstimateInputs } from "../_lib/estimateInputs";
import { LinePriceTable } from "../_components/LinePriceTable";
import { QuoteReasonChips } from "../_components/QuoteReasonChips";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08, spec §3 Step 4. The Total-bid band (quote-aware) + the
 * customer document (`LinePriceTable`) + the required reason chips when
 * an override is active + Record-only switch + internal summary + the
 * SECONDARY "Save estimate" (no push) button. Success is a WIZARD-level
 * concern — `EstimateWizard.tsx` swaps in a dedicated success screen,
 * mirroring the old builder's pattern of replacing the whole shell, not
 * just this step.
 *
 * Fix round 1 (adversarial review, I6): the save orchestration itself
 * (`handleSave`, `savingKind`/error state) moved UP into `EstimateWizard`,
 * because its PRIMARY action ("Save and send to GHL", or "Save estimate"
 * itself when Record only is on) now lives in the wizard's fixed footer
 * (mockup line 250), not in this step's own content — a footer button and
 * a content button can't share one component's local state. This
 * component is now a mostly-presentational view over props the wizard
 * computes; it keeps only the SECONDARY no-push "Save estimate" button,
 * shown solely when the footer's primary is the SEND action (Record only
 * off) — when Record only is on, the footer's primary already IS "Save
 * estimate", so a second identical button here would be redundant.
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
  patch: (partial: Partial<WizardState>) => void;
  onEditLine: (index: number, price: number) => void;
  /** The in-content secondary "Save estimate" (no push) action. */
  onSaveEstimateOnly: () => void;
  savingKind: "send" | "save" | null;
  error: string | null;
  fieldErrors: string[];
  /** Fix round 1 (M3): `stepIsComplete(4, state).ok`, computed once by the
   *  wizard — disables the secondary Save button the same way steps 1-3
   *  disable Next (the wizard's footer shows the matching missing-field
   *  hint). */
  stepComplete: boolean;
}

export function ReviewStep({
  state,
  ratesConfig,
  estimator,
  patch,
  onEditLine,
  onSaveEstimateOnly,
  savingKind,
  error,
  fieldErrors,
  stepComplete,
}: ReviewStepProps) {
  const outputs = computeEstimate(wizardStateToEstimateInputs(state), ratesConfig.rates);
  const jobSpecificCosts = wizardStateToEstimateInputs(state).jobSpecificCosts;
  const hours = parseNonNegativeDecimal(state.totalJobHoursRaw);
  const loads = parseNonNegativeDecimal(state.dumpCountRaw);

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

      {!state.isPathB ? (
        <Button
          variant="secondary"
          disabled={savingKind !== null || !stepComplete}
          onClick={onSaveEstimateOnly}
        >
          {savingKind === "save" ? "Saving…" : "Save estimate"}
        </Button>
      ) : null}
    </div>
  );
}

export default ReviewStep;
