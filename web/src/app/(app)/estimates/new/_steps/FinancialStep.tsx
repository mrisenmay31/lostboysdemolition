"use client";

import { useState } from "react";
import { computeEstimate } from "@/lib/pricing";
import type { RatesConfig } from "@/lib/rates";
import { Button, Card, ChipGroup, Field, Input, TotalBand, type ChipOption } from "@/components/ui";
import { breakdownSum, type MarkupChip, type WizardState } from "@/lib/estimates/wizard";
import { isInvalidDecimalInput, parseNonNegativeDecimal } from "@/lib/estimates/builderLogic";
import { wizardStateToEstimateInputs } from "../_lib/estimateInputs";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08, spec §3 Step 3. `TotalBand` on top (fed live by
 * `computeEstimate`) · direct costs (hours/dumps/other job costs +
 * "+ Break it down") · profit margin chips. Matt's ruling (plan brief):
 * dumps carries NO helper text. Every field here is a Financial-step
 * field per the brief's "resetPrices: true" rule — any change re-splits
 * Review's line prices via the wizard reducer's PATCH action.
 */
export interface FinancialStepProps {
  state: WizardState;
  ratesConfig: RatesConfig;
  patch: (partial: Partial<WizardState>, opts?: { resetPrices?: boolean }) => void;
}

const MARKUP_CHIP_OPTIONS: ChipOption<MarkupChip>[] = [
  { value: "20", label: "20%" },
  { value: "25", label: "25%" },
  { value: "30", label: "30%" },
  { value: "35", label: "35%" },
  { value: "other", label: "Other…" },
];

export function FinancialStep({ state, ratesConfig, patch }: FinancialStepProps) {
  const [otherMarkupRaw, setOtherMarkupRaw] = useState(() => String(state.markupPct));

  const outputs = computeEstimate(wizardStateToEstimateInputs(state), ratesConfig.rates);
  const jobSpecificCosts = wizardStateToEstimateInputs(state).jobSpecificCosts;

  function handleBreakdownFieldChange(field: keyof WizardState["breakdown"], raw: string) {
    const nextBreakdown = { ...state.breakdown, [field]: raw };
    const sum = breakdownSum({
      materials: parseNonNegativeDecimal(nextBreakdown.materialsRaw),
      rentals: parseNonNegativeDecimal(nextBreakdown.rentalsRaw),
      subcontractors: parseNonNegativeDecimal(nextBreakdown.subcontractorsRaw),
      otherDirect: parseNonNegativeDecimal(nextBreakdown.otherDirectRaw),
    });
    patch(
      { breakdown: nextBreakdown, otherJobCostsRaw: String(sum) },
      { resetPrices: true },
    );
  }

  function toggleBreakdown() {
    if (state.breakdownOpen) {
      patch({ breakdownOpen: false });
      return;
    }
    // Opening the disclosure for the first time seeds "Other direct
    // costs" with the current lump, so the sum matches what was already
    // entered — same direction of data flow wizard.ts's
    // wizardStateFromEstimateDetail uses for a lump-only parent.
    patch({
      breakdownOpen: true,
      breakdown: {
        materialsRaw: "0",
        rentalsRaw: "0",
        subcontractorsRaw: "0",
        otherDirectRaw: state.otherJobCostsRaw || "0",
      },
    });
  }

  function handleMarkupChipChange(value: MarkupChip) {
    if (value === "other") {
      // Fix round 1 (M2): seed the "Other…" input from the CURRENT
      // markupPct at the moment it's revealed, not whatever markupPct was
      // when FinancialStep first mounted — otherwise clicking a preset
      // chip and THEN "Other…" would show the stale mount-time value.
      setOtherMarkupRaw(String(state.markupPct));
      patch({ markupChip: "other" });
      return;
    }
    patch({ markupChip: value, markupPct: Number(value) }, { resetPrices: true });
  }

  function handleOtherMarkupChange(raw: string) {
    setOtherMarkupRaw(raw);
    patch({ markupPct: parseNonNegativeDecimal(raw), markupChip: "other" }, { resetPrices: true });
  }

  return (
    <div className="grid gap-3">
      <TotalBand
        total={outputs.totalBid}
        trueMarginPct={outputs.trueMarginPct}
        hours={outputs.effectiveHours}
        loads={parseNonNegativeDecimal(state.dumpCountRaw)}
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

      <Card title="Direct costs">
        <Field
          label="Total labor hours"
          htmlFor="total-hours"
          error={isInvalidDecimalInput(state.totalJobHoursRaw) ? "Not a number." : undefined}
        >
          <Input
            id="total-hours"
            inputMode="decimal"
            unit="hrs"
            value={state.totalJobHoursRaw}
            onChange={(e) => patch({ totalJobHoursRaw: e.target.value }, { resetPrices: true })}
            aria-describedby={isInvalidDecimalInput(state.totalJobHoursRaw) ? "total-hours-error" : undefined}
          />
        </Field>
        <Field
          label="Dumps"
          htmlFor="dumps"
          error={isInvalidDecimalInput(state.dumpCountRaw) ? "Not a number." : undefined}
        >
          <Input
            id="dumps"
            inputMode="decimal"
            unit="loads"
            value={state.dumpCountRaw}
            onChange={(e) => patch({ dumpCountRaw: e.target.value }, { resetPrices: true })}
            aria-describedby={isInvalidDecimalInput(state.dumpCountRaw) ? "dumps-error" : undefined}
          />
        </Field>
        <Field
          label="Other job costs"
          htmlFor="other-job-costs"
          error={isInvalidDecimalInput(state.otherJobCostsRaw) ? "Not a number." : undefined}
        >
          <Input
            id="other-job-costs"
            inputMode="decimal"
            unit="$"
            readOnly={state.breakdownOpen}
            value={state.otherJobCostsRaw}
            onChange={(e) => patch({ otherJobCostsRaw: e.target.value }, { resetPrices: true })}
            aria-describedby={
              isInvalidDecimalInput(state.otherJobCostsRaw) ? "other-job-costs-error" : undefined
            }
          />
        </Field>
        <Button variant="quiet" onClick={toggleBreakdown} aria-expanded={state.breakdownOpen}>
          {state.breakdownOpen ? "− Hide breakdown" : "+ Break it down"}
        </Button>
        {state.breakdownOpen ? (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Materials" htmlFor="bd-materials">
              <Input
                id="bd-materials"
                inputMode="decimal"
                value={state.breakdown.materialsRaw}
                onChange={(e) => handleBreakdownFieldChange("materialsRaw", e.target.value)}
              />
            </Field>
            <Field label="Rentals" htmlFor="bd-rentals">
              <Input
                id="bd-rentals"
                inputMode="decimal"
                value={state.breakdown.rentalsRaw}
                onChange={(e) => handleBreakdownFieldChange("rentalsRaw", e.target.value)}
              />
            </Field>
            <Field label="Subcontractors" htmlFor="bd-subcontractors">
              <Input
                id="bd-subcontractors"
                inputMode="decimal"
                value={state.breakdown.subcontractorsRaw}
                onChange={(e) => handleBreakdownFieldChange("subcontractorsRaw", e.target.value)}
              />
            </Field>
            <Field label="Other direct costs" htmlFor="bd-other-direct">
              <Input
                id="bd-other-direct"
                inputMode="decimal"
                value={state.breakdown.otherDirectRaw}
                onChange={(e) => handleBreakdownFieldChange("otherDirectRaw", e.target.value)}
              />
            </Field>
          </div>
        ) : null}
      </Card>

      <Card title="Profit margin">
        <ChipGroup
          ariaLabel="Profit margin"
          options={MARKUP_CHIP_OPTIONS}
          value={state.markupChip}
          onChange={(value) => handleMarkupChipChange(value as MarkupChip)}
        />
        {state.markupChip === "other" ? (
          <Field label="Custom profit margin" htmlFor="other-markup">
            <Input
              id="other-markup"
              inputMode="decimal"
              unit="%"
              value={otherMarkupRaw}
              onChange={(e) => handleOtherMarkupChange(e.target.value)}
            />
          </Field>
        ) : null}
        <p className="m-0 text-xs text-muted">
          Applied on top of direct costs and overhead. The realized share of the price shows as
          true margin above.
        </p>
      </Card>
    </div>
  );
}

export default FinancialStep;
