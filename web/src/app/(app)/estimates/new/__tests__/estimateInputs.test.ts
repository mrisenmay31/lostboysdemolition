import { describe, expect, it } from "vitest";
import { DEFAULT_RATES } from "@/lib/pricing";
import { initialWizardState } from "@/lib/estimates/wizard";
import { calculatedBidForState, wizardStateToEstimateInputs } from "../_lib/estimateInputs";

describe("wizardStateToEstimateInputs", () => {
  it("uses the lump when the breakdown is closed", () => {
    const state = { ...initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 }) };
    state.totalJobHoursRaw = "10";
    state.dumpCountRaw = "1";
    state.otherJobCostsRaw = "50";
    const inputs = wizardStateToEstimateInputs(state);
    expect(inputs).toEqual({
      laborMethod: "total_hours",
      totalJobHours: 10,
      dumpCount: 1,
      jobSpecificCosts: 50,
      markupPct: 25,
    });
  });

  it("sums the breakdown when open, ignoring the lump field", () => {
    const state = { ...initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 }) };
    state.otherJobCostsRaw = "999"; // must be ignored once breakdownOpen
    state.breakdownOpen = true;
    state.breakdown = {
      materialsRaw: "10",
      rentalsRaw: "5",
      subcontractorsRaw: "0",
      otherDirectRaw: "2.5",
    };
    const inputs = wizardStateToEstimateInputs(state);
    expect(inputs.jobSpecificCosts).toBe(17.5);
  });

  it("treats blank/garbage financial fields as 0, not NaN", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    const inputs = wizardStateToEstimateInputs(state);
    expect(inputs.totalJobHours).toBe(0);
    expect(inputs.dumpCount).toBe(0);
    expect(inputs.jobSpecificCosts).toBe(0);
  });
});

describe("calculatedBidForState", () => {
  it("matches a direct computeEstimate() call for the same inputs", () => {
    const state = { ...initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 }) };
    state.totalJobHoursRaw = "20";
    state.dumpCountRaw = "1";
    state.otherJobCostsRaw = "0";
    const bid = calculatedBidForState(state, DEFAULT_RATES);
    // 20hrs*26 + 300*1 = 520+300=820 direct; overhead 20*23=460; profit (820+460)*0.25=320;
    // cc = (820+460+320)*0.035 = 56; total = 820+460+320+56 = 1656
    expect(bid).toBe(1656);
  });

  it("changes when markupPct changes", () => {
    const base = { ...initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 }) };
    base.totalJobHoursRaw = "20";
    base.dumpCountRaw = "1";
    const at25 = calculatedBidForState(base, DEFAULT_RATES);
    const at35 = calculatedBidForState({ ...base, markupPct: 35 }, DEFAULT_RATES);
    expect(at35).toBeGreaterThan(at25);
  });
});
