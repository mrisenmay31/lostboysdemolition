import { describe, expect, it } from "vitest";
import {
  QUOTE_REASON_CHIPS,
  applyLineEdit,
  breakdownSum,
  deriveEconomics,
  initialWizardState,
  parseWizardState,
  resetLinePrices,
  splitEvenCents,
  stepIsComplete,
  wizardStateFromEstimateDetail,
  wizardStateToEstimateDraft,
  type WizardState,
} from "@/lib/estimates/wizard";
import type {
  EstimateDetail,
  EstimateFinancialDetailsRow,
  EstimateLineItemRow,
  EstimateRow,
  LineItemDraft,
} from "@/lib/estimates/types";
import type { EstimateOutputs } from "@/lib/pricing";

// ---------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------

function line(overrides: Partial<LineItemDraft> = {}): LineItemDraft {
  return { name: "Interior demo", customerPrice: 100, isCustom: false, sortOrder: 0, ...overrides };
}

function baseState(overrides: Partial<WizardState> = {}): WizardState {
  return {
    ...initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 }),
    ...overrides,
  };
}

const outputs: EstimateOutputs = {
  effectiveHours: 34,
  laborCost: 884,
  dumpFees: 300,
  totalDirect: 1184,
  overhead: 782,
  profit: 491.5,
  ccFee: 86.01,
  totalBid: 2543.51,
  trueMarginPct: 19.32,
};

function estimateRow(overrides: Partial<EstimateRow> = {}): EstimateRow {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    estimate_number: 1414,
    version: 1,
    supersedes_estimate_id: null,
    status: "draft",
    job_number: null,
    job_name: "Jorge's Interior",
    client_name: "Jorge Ramirez",
    client_type: "Homeowner",
    client_email: "jorge@example.com",
    client_phone: "555-0100",
    job_address: "123 Main St",
    city: "Provo",
    job_type: "Residential",
    estimate_date: "2026-08-01",
    job_details: "Interior demo",
    client_business_name: null,
    requested_start_date: null,
    labor_method: "total_hours",
    total_job_hours: 34,
    days_at_job: null,
    num_employees: null,
    dump_count: 1,
    job_specific_costs: 65,
    markup_pct: 25,
    labor_rate: 26,
    overhead_rate: 23,
    dump_rate: 300,
    cc_fee_rate: 0.035,
    labor_cost: 884,
    dump_fees: 300,
    total_direct: 1184,
    overhead: 782,
    profit: 491.5,
    cc_fee: 86.01,
    total_bid: 2543.51,
    true_margin_pct: 19.32,
    quoted_price: null,
    quote_override_reason: null,
    source: "app",
    airtable_estimate_id: null,
    created_at: "2026-08-01T00:00:00Z",
    created_by: null,
    created_by_name: "Dane",
    is_path_b: false,
    ...overrides,
  };
}

function lineItemRow(overrides: Partial<EstimateLineItemRow> = {}): EstimateLineItemRow {
  return {
    id: "22222222-2222-2222-2222-222222222222",
    estimate_id: "11111111-1111-1111-1111-111111111111",
    scope_library_id: "33333333-3333-3333-3333-333333333333",
    name: "Interior demo",
    description: "Full interior",
    labor_hours: 0,
    dump_count: 0,
    materials_cost: 0,
    customer_price: 2543.51,
    is_custom: false,
    sort_order: 0,
    created_at: "2026-08-01T00:00:00Z",
    ...overrides,
  };
}

function financialDetailsRow(overrides: Partial<EstimateFinancialDetailsRow> = {}): EstimateFinancialDetailsRow {
  return {
    estimate_id: "11111111-1111-1111-1111-111111111111",
    formula_version: "economic-v1",
    productive_hours: 34,
    operational_labor_cost: 884,
    materials_cost: 0,
    rentals_cost: 0,
    expected_dump_cost: 65,
    subcontractors_cost: 0,
    other_direct_cost: 0,
    allocated_overhead: 782,
    expected_processing_cost: 86.01,
    risk_pricing_allowance: 235,
    markup_amount: 491.5,
    processing_pricing_allowance: 86.01,
    discount_amount: 0,
    customer_price: 2543.51,
    planned_economic_profit: 726.5,
    planned_profit_pct: 28.56,
    created_at: "2026-08-01T00:00:00Z",
    ...overrides,
  };
}

function estimateDetail(overrides: Partial<EstimateDetail> = {}): EstimateDetail {
  const estimate = overrides.estimate ?? estimateRow();
  return {
    estimate,
    lineItems: [lineItemRow()],
    versionChain: [estimate],
    auditTrail: [],
    pushState: null,
    financialDetails: financialDetailsRow(),
    identityLink: null,
    presentation: null,
    acceptanceState: null,
    ...overrides,
  };
}

// ---------------------------------------------------------------
// splitEvenCents
// ---------------------------------------------------------------

describe("splitEvenCents", () => {
  it("n=0 returns an empty array", () => {
    expect(splitEvenCents(1000, 0)).toEqual([]);
  });

  it("n=1 returns the whole total as a single element", () => {
    expect(splitEvenCents(1000, 1)).toEqual([1000]);
  });

  it("splits evenly when the total divides cleanly", () => {
    expect(splitEvenCents(900, 3)).toEqual([300, 300, 300]);
  });

  it("front-loads the remainder cents when it doesn't divide cleanly (1000/3)", () => {
    expect(splitEvenCents(1000, 3)).toEqual([334, 333, 333]);
  });

  it("splits across 7 lines with a 2-cent remainder", () => {
    // 1000 / 7 = 142 r 6 -> six lines get 143, one gets 142
    const result = splitEvenCents(1000, 7);
    expect(result).toEqual([143, 143, 143, 143, 143, 143, 142]);
    expect(result.reduce((a, b) => a + b, 0)).toBe(1000);
  });

  it("always sums exactly to totalCents regardless of remainder", () => {
    for (const [total, n] of [[1, 3], [100001, 13], [7, 7], [0, 4]] as const) {
      const result = splitEvenCents(total, n);
      expect(result.reduce((a, b) => a + b, 0)).toBe(total);
      expect(result).toHaveLength(n);
    }
  });

  it("$0.01 remainder case: 1 cent split 2 ways", () => {
    expect(splitEvenCents(1, 2)).toEqual([1, 0]);
  });

  it("fix round 1: rounds a fractional totalCents to the nearest cent before splitting", () => {
    expect(splitEvenCents(1000.4, 2)).toEqual([500, 500]);
    // Math.round(1000.6) = 1001; 1001/3 = 333 r2 -> two lines get 334
    expect(splitEvenCents(1000.6, 3)).toEqual([334, 334, 333]);
  });

  it("fix round 1: returns [] for a non-finite totalCents (NaN/Infinity) rather than propagating garbage", () => {
    expect(splitEvenCents(Number.NaN, 3)).toEqual([]);
    expect(splitEvenCents(Number.POSITIVE_INFINITY, 3)).toEqual([]);
    expect(splitEvenCents(Number.NEGATIVE_INFINITY, 3)).toEqual([]);
  });
});

// ---------------------------------------------------------------
// applyLineEdit
// ---------------------------------------------------------------

describe("applyLineEdit", () => {
  it("sets the edited line's customerPrice (cent-rounded)", () => {
    const lines = [line({ name: "A", customerPrice: 100 }), line({ name: "B", customerPrice: 100 })];
    const { lines: result } = applyLineEdit(lines, 0, 150.005, 250);
    expect(result[0].customerPrice).toBe(150.01);
    expect(result[1].customerPrice).toBe(100);
  });

  it("does not mutate the input array", () => {
    const lines = [line({ name: "A", customerPrice: 100 })];
    const snapshot = JSON.parse(JSON.stringify(lines));
    applyLineEdit(lines, 0, 200, 200);
    expect(lines).toEqual(snapshot);
  });

  it("returns quotedPrice = null when the new line sum equals the calculated bid to the cent", () => {
    const lines = [line({ name: "A", customerPrice: 100 }), line({ name: "B", customerPrice: 100 })];
    const { quotedPrice } = applyLineEdit(lines, 0, 150, 250);
    expect(quotedPrice).toBeNull();
  });

  it("returns the cent-rounded sum as quotedPrice when it differs from the calculated bid", () => {
    const lines = [line({ name: "A", customerPrice: 100 }), line({ name: "B", customerPrice: 100 })];
    const { quotedPrice } = applyLineEdit(lines, 0, 175, 250);
    expect(quotedPrice).toBe(275);
  });

  it("treats a sum matching the bid after rounding as equal (no float-noise false positive)", () => {
    const lines = [line({ name: "A", customerPrice: 100 })];
    const { quotedPrice } = applyLineEdit(lines, 0, 100.0000001, 100);
    expect(quotedPrice).toBeNull();
  });
});

// ---------------------------------------------------------------
// breakdownSum
// ---------------------------------------------------------------

describe("breakdownSum", () => {
  it("sums the four categories", () => {
    expect(breakdownSum({ materials: 40, rentals: 20, subcontractors: 15, otherDirect: 25 })).toBe(100);
  });

  it("cent-rounds the sum", () => {
    expect(breakdownSum({ materials: 10.005, rentals: 0, subcontractors: 0, otherDirect: 0 })).toBe(10.01);
  });

  it("all zero -> zero", () => {
    expect(breakdownSum({ materials: 0, rentals: 0, subcontractors: 0, otherDirect: 0 })).toBe(0);
  });
});

// ---------------------------------------------------------------
// deriveEconomics
// ---------------------------------------------------------------

describe("deriveEconomics", () => {
  it("no breakdown: folds jobSpecificCosts into otherDirectCost, zeroing the other three", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({ jobName: "Job", clientName: "Client", otherJobCostsRaw: "65" }),
    );
    const result = deriveEconomics(draft, outputs, 65);
    expect(result.materialsCost).toBe(0);
    expect(result.rentalsCost).toBe(0);
    expect(result.subcontractorsCost).toBe(0);
    expect(result.otherDirectCost).toBe(65);
  });

  it("breakdown present: maps the four categories straight across", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        breakdownOpen: true,
        breakdown: {
          materialsRaw: "40",
          rentalsRaw: "20",
          subcontractorsRaw: "15",
          otherDirectRaw: "25",
        },
      }),
    );
    const result = deriveEconomics(draft, outputs, 65);
    expect(result.materialsCost).toBe(40);
    expect(result.rentalsCost).toBe(20);
    expect(result.subcontractorsCost).toBe(15);
    expect(result.otherDirectCost).toBe(25);
  });

  it("expectedDumpCost = dumpCount * dumpCostPerLoad, cent-rounded", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({ jobName: "Job", clientName: "Client", dumpCountRaw: "1.5" }),
    );
    const result = deriveEconomics(draft, outputs, 65);
    expect(result.expectedDumpCost).toBe(97.5);
  });

  it("defaults dumpCostPerLoad to 65 when omitted", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({ jobName: "Job", clientName: "Client", dumpCountRaw: "2" }),
    );
    const result = deriveEconomics(draft, outputs);
    expect(result.expectedDumpCost).toBe(130);
  });

  it("expectedProcessingCost = outputs.ccFee", () => {
    const draft = wizardStateToEstimateDraft(baseState({ jobName: "Job", clientName: "Client" }));
    const result = deriveEconomics(draft, outputs, 65);
    expect(result.expectedProcessingCost).toBe(outputs.ccFee);
  });
});

// ---------------------------------------------------------------
// stepIsComplete
// ---------------------------------------------------------------

describe("stepIsComplete — Step 1 (Job)", () => {
  it("incomplete when jobName is blank", () => {
    const result = stepIsComplete(1, baseState({ jobName: "" }));
    expect(result.ok).toBe(false);
    expect(result.missing).toContain("jobName");
  });

  it("incomplete when jobName is whitespace-only", () => {
    expect(stepIsComplete(1, baseState({ jobName: "   " })).ok).toBe(false);
  });

  it("complete with a non-blank jobName and zero scope lines", () => {
    const result = stepIsComplete(1, baseState({ jobName: "Job", scopeLines: [] }));
    expect(result).toEqual({ ok: true, missing: [] });
  });
});

describe("stepIsComplete — Step 2 (Client)", () => {
  it("incomplete when clientName is blank", () => {
    const result = stepIsComplete(2, baseState({ clientName: "" }));
    expect(result.ok).toBe(false);
    expect(result.missing).toContain("clientName");
  });

  it("complete with a non-blank clientName", () => {
    expect(stepIsComplete(2, baseState({ clientName: "Jorge" }))).toEqual({ ok: true, missing: [] });
  });
});

describe("stepIsComplete — Step 3 (Financial)", () => {
  it("incomplete when totalJobHoursRaw is blank", () => {
    const result = stepIsComplete(
      3,
      baseState({ totalJobHoursRaw: "", dumpCountRaw: "1", markupPct: 25 }),
    );
    expect(result.ok).toBe(false);
    expect(result.missing).toContain("totalJobHoursRaw");
  });

  it("incomplete when dumpCountRaw is blank", () => {
    const result = stepIsComplete(
      3,
      baseState({ totalJobHoursRaw: "34", dumpCountRaw: "", markupPct: 25 }),
    );
    expect(result.missing).toContain("dumpCountRaw");
  });

  it("incomplete when a raw field is garbage (does not parse)", () => {
    const result = stepIsComplete(
      3,
      baseState({ totalJobHoursRaw: "abc", dumpCountRaw: "1", markupPct: 25 }),
    );
    expect(result.missing).toContain("totalJobHoursRaw");
  });

  it("complete when hours/dumps are exactly 0 (a legal, non-blank value)", () => {
    const result = stepIsComplete(
      3,
      baseState({ totalJobHoursRaw: "0", dumpCountRaw: "0", markupPct: 25 }),
    );
    expect(result).toEqual({ ok: true, missing: [] });
  });

  it("incomplete when markupPct is negative", () => {
    const result = stepIsComplete(
      3,
      baseState({ totalJobHoursRaw: "34", dumpCountRaw: "1", markupPct: -5 }),
    );
    expect(result.missing).toContain("markupPct");
  });

  it("complete with valid hours/dumps/markupPct", () => {
    const result = stepIsComplete(
      3,
      baseState({ totalJobHoursRaw: "34", dumpCountRaw: "1", markupPct: 25 }),
    );
    expect(result).toEqual({ ok: true, missing: [] });
  });
});

describe("stepIsComplete — Step 4 (Review)", () => {
  it("complete when quotedPrice is null (no override — nothing to justify)", () => {
    const result = stepIsComplete(4, baseState({ quotedPrice: null }));
    expect(result).toEqual({ ok: true, missing: [] });
  });

  it("incomplete when quotedPrice is non-null and no reason chip/text is set", () => {
    const result = stepIsComplete(
      4,
      baseState({ quotedPrice: 2500, quoteReasonChip: null, quoteReasonText: "" }),
    );
    expect(result.ok).toBe(false);
    expect(result.missing).toContain("quoteReason");
  });

  it("complete when a non-'Other…' chip is selected", () => {
    const result = stepIsComplete(
      4,
      baseState({ quotedPrice: 2500, quoteReasonChip: "Rounded", quoteReasonText: "" }),
    );
    expect(result).toEqual({ ok: true, missing: [] });
  });

  it("incomplete when 'Other…' is selected but the free text is blank", () => {
    const result = stepIsComplete(
      4,
      baseState({ quotedPrice: 2500, quoteReasonChip: "Other…", quoteReasonText: "   " }),
    );
    expect(result.ok).toBe(false);
  });

  it("complete when 'Other…' is selected with non-blank free text", () => {
    const result = stepIsComplete(
      4,
      baseState({ quotedPrice: 2500, quoteReasonChip: "Other…", quoteReasonText: "Rounded for the invoice" }),
    );
    expect(result).toEqual({ ok: true, missing: [] });
  });
});

// ---------------------------------------------------------------
// QUOTE_REASON_CHIPS
// ---------------------------------------------------------------

describe("QUOTE_REASON_CHIPS", () => {
  it("is the locked four-chip list, in order", () => {
    expect(QUOTE_REASON_CHIPS).toEqual(["Rounded", "Competitive", "Customer budget", "Other…"]);
  });
});

// ---------------------------------------------------------------
// initialWizardState
// ---------------------------------------------------------------

describe("initialWizardState", () => {
  it("seeds estimateDate/markupPct from defaults, everything else blank/empty/null", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    expect(state.schemaVersion).toBe(1);
    expect(state.estimateDate).toBe("2026-09-08");
    expect(state.markupPct).toBe(25);
    expect(state.markupChip).toBe("25");
    expect(state.jobName).toBe("");
    expect(state.scopeLines).toEqual([]);
    expect(state.jobType).toBeNull();
    expect(state.clientType).toBeNull();
    expect(state.breakdownOpen).toBe(false);
    expect(state.quotedPrice).toBeNull();
    expect(state.isPathB).toBe(false);
  });

  it("marks markupChip 'other' for a non-preset markupPct", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 22 });
    expect(state.markupChip).toBe("other");
  });

  it("recognizes each of the four preset markup chips", () => {
    for (const pct of [20, 25, 30, 35]) {
      const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: pct });
      expect(state.markupChip).toBe(String(pct));
    }
  });
});

// ---------------------------------------------------------------
// parseWizardState — round trip + garbage rejection
// ---------------------------------------------------------------

describe("parseWizardState", () => {
  it("round-trips a full state through JSON with no loss", () => {
    const state = baseState({
      jobName: "Jorge's Interior",
      jobAddress: "123 Main St",
      city: "Provo",
      jobType: "Residential",
      scopeLines: [line({ name: "Interior demo", customerPrice: 500, isCustom: false, sortOrder: 0 })],
      requestedStartDate: "2026-10-01",
      jobDetails: "Notes",
      clientName: "Jorge Ramirez",
      clientType: "Homeowner",
      clientBusinessName: "",
      clientPhone: "555-0100",
      clientEmail: "jorge@example.com",
      totalJobHoursRaw: "34",
      dumpCountRaw: "1",
      otherJobCostsRaw: "65",
      breakdownOpen: true,
      breakdown: {
        materialsRaw: "10",
        rentalsRaw: "5",
        subcontractorsRaw: "0",
        otherDirectRaw: "50",
      },
      markupPct: 25,
      markupChip: "25",
      pricesTouched: true,
      quotedPrice: 2500,
      quoteReasonChip: "Rounded",
      quoteReasonText: "",
      isPathB: false,
    });

    const roundTripped = parseWizardState(JSON.parse(JSON.stringify(state)));
    expect(roundTripped).toEqual(state);
  });

  it("round-trips the fresh initial state", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    const roundTripped = parseWizardState(JSON.parse(JSON.stringify(state)));
    expect(roundTripped).toEqual(state);
  });

  it("returns null for garbage input", () => {
    expect(parseWizardState({ nope: true })).toBeNull();
    expect(parseWizardState(null)).toBeNull();
    expect(parseWizardState("a string")).toBeNull();
    expect(parseWizardState(42)).toBeNull();
  });

  it("returns null when a required field is the wrong type", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    expect(parseWizardState({ ...state, jobName: 123 })).toBeNull();
    expect(parseWizardState({ ...state, markupPct: "25" })).toBeNull();
  });

  it("returns null for a mismatched schemaVersion", () => {
    const state = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });
    expect(parseWizardState({ ...state, schemaVersion: 2 })).toBeNull();
  });

  // W fix round 3 (task-W-review-2.md New Breakage): ghlIdentity must
  // travel with the draft payload so a resumed/remounted draft can still
  // link to GHL — round-trips a real identity, coerces garbage to null
  // (WITHOUT failing the whole parse), and defaults absent to null.
  describe("ghlIdentity", () => {
    it("round-trips a valid identity", () => {
      const state = baseState({
        ghlIdentity: { ghlContactId: "contact-1", ghlOpportunityId: "opp-1" },
      });
      const roundTripped = parseWizardState(JSON.parse(JSON.stringify(state)));
      expect(roundTripped?.ghlIdentity).toEqual({ ghlContactId: "contact-1", ghlOpportunityId: "opp-1" });
    });

    it("round-trips a valid identity with no ghlContactId", () => {
      const state = baseState({ ghlIdentity: { ghlOpportunityId: "opp-1" } });
      const roundTripped = parseWizardState(JSON.parse(JSON.stringify(state)));
      expect(roundTripped?.ghlIdentity).toEqual({ ghlOpportunityId: "opp-1" });
    });

    it("coerces garbage to null without failing the whole parse", () => {
      const state = baseState();
      // missing ghlOpportunityId
      expect(parseWizardState({ ...state, ghlIdentity: { ghlContactId: "c1" } })?.ghlIdentity).toBeNull();
      // ghlOpportunityId is the wrong type
      expect(
        parseWizardState({ ...state, ghlIdentity: { ghlOpportunityId: 42 } })?.ghlIdentity,
      ).toBeNull();
      // not an object at all
      expect(parseWizardState({ ...state, ghlIdentity: "opp-1" })?.ghlIdentity).toBeNull();
      expect(parseWizardState({ ...state, ghlIdentity: 42 })?.ghlIdentity).toBeNull();
      // the rest of the state still parses successfully in every case
      expect(parseWizardState({ ...state, ghlIdentity: "opp-1" })).not.toBeNull();
    });

    it("defaults to null when absent", () => {
      const state = baseState();
      // A JSON replacer returning `undefined` OMITS the key entirely, so the
      // parsed input genuinely lacks `ghlIdentity` (W fix round 4: the older
      // `const { ghlIdentity: _omit, ... }` form tripped
      // `@typescript-eslint/no-unused-vars`, which this config runs with no
      // `varsIgnorePattern` — the underscore suppresses nothing).
      const withoutIdentity = JSON.parse(
        JSON.stringify(state, (k, v) => (k === "ghlIdentity" ? undefined : v)),
      );
      expect(parseWizardState(withoutIdentity)?.ghlIdentity).toBeNull();
    });

    it("defaults to null when explicitly null", () => {
      const state = baseState({ ghlIdentity: null });
      expect(parseWizardState(JSON.parse(JSON.stringify(state)))?.ghlIdentity).toBeNull();
    });
  });
});

// ---------------------------------------------------------------
// resetLinePrices
// ---------------------------------------------------------------

describe("resetLinePrices", () => {
  it("splits the calculated bid evenly across scope lines in cents", () => {
    const state = baseState({
      scopeLines: [line({ name: "A" }), line({ name: "B" }), line({ name: "C" })],
      pricesTouched: true,
      quotedPrice: 999,
      quoteReasonChip: "Rounded",
      quoteReasonText: "was rounded",
    });
    const result = resetLinePrices(state, 10);
    expect(result.scopeLines.map((l) => l.customerPrice)).toEqual([3.34, 3.33, 3.33]);
    expect(result.scopeLines.reduce((sum, l) => sum + l.customerPrice, 0)).toBeCloseTo(10, 2);
  });

  it("clears pricesTouched, quotedPrice, and the reason", () => {
    const state = baseState({
      scopeLines: [line({ name: "A" })],
      pricesTouched: true,
      quotedPrice: 999,
      quoteReasonChip: "Rounded",
      quoteReasonText: "was rounded",
    });
    const result = resetLinePrices(state, 100);
    expect(result.pricesTouched).toBe(false);
    expect(result.quotedPrice).toBeNull();
    expect(result.quoteReasonChip).toBeNull();
    expect(result.quoteReasonText).toBe("");
  });

  it("is a no-op on scopeLines when there are none", () => {
    const state = baseState({ scopeLines: [] });
    const result = resetLinePrices(state, 500);
    expect(result.scopeLines).toEqual([]);
  });

  it("does not mutate the input state", () => {
    const state = baseState({ scopeLines: [line({ name: "A", customerPrice: 1 })] });
    const snapshot = JSON.parse(JSON.stringify(state));
    resetLinePrices(state, 500);
    expect(state).toEqual(snapshot);
  });
});

// ---------------------------------------------------------------
// wizardStateToEstimateDraft
// ---------------------------------------------------------------

describe("wizardStateToEstimateDraft", () => {
  it("maps the Job/Client/Financial fields through, blanking optional free text to null", () => {
    const state = baseState({
      jobName: "Jorge's Interior",
      jobAddress: "",
      city: "Provo",
      jobType: "Residential",
      estimateDate: "2026-09-08",
      requestedStartDate: "2026-10-01",
      jobDetails: "  ",
      clientName: "Jorge Ramirez",
      clientType: "Homeowner",
      clientBusinessName: "",
      clientPhone: "555-0100",
      clientEmail: "",
      totalJobHoursRaw: "34",
      dumpCountRaw: "1",
      otherJobCostsRaw: "65",
      markupPct: 25,
      isPathB: true,
    });

    const draft = wizardStateToEstimateDraft(state);

    expect(draft.jobName).toBe("Jorge's Interior");
    expect(draft.jobAddress).toBeNull();
    expect(draft.city).toBe("Provo");
    expect(draft.jobType).toBe("Residential");
    expect(draft.estimateDate).toBe("2026-09-08");
    expect(draft.requestedStartDate).toBe("2026-10-01");
    expect(draft.jobDetails).toBeNull();
    expect(draft.clientName).toBe("Jorge Ramirez");
    expect(draft.clientType).toBe("Homeowner");
    expect(draft.clientBusinessName).toBeNull();
    expect(draft.clientPhone).toBe("555-0100");
    expect(draft.clientEmail).toBeNull();
    expect(draft.laborMethod).toBe("total_hours");
    expect(draft.totalJobHours).toBe(34);
    expect(draft.daysAtJob).toBeNull();
    expect(draft.numEmployees).toBeNull();
    expect(draft.dumpCount).toBe(1);
    expect(draft.markupPct).toBe(25);
    expect(draft.isPathB).toBe(true);
  });

  it("fix round 1: keeps clientBusinessName only for Contractor, nulling it for Homeowner even if typed", () => {
    const contractorDraft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        clientType: "Contractor",
        clientBusinessName: "Ramirez LLC",
      }),
    );
    expect(contractorDraft.clientBusinessName).toBe("Ramirez LLC");

    // The exact bug scenario: typed under Contractor, then the type is
    // flipped to Homeowner WITHOUT clearing WizardState.clientBusinessName
    // (W must not clear it — see the field's WizardState doc comment) —
    // the conversion boundary is what must null it out.
    const homeownerDraft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        clientType: "Homeowner",
        clientBusinessName: "Ramirez LLC",
      }),
    );
    expect(homeownerDraft.clientBusinessName).toBeNull();

    const nullTypeDraft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        clientType: null,
        clientBusinessName: "Ramirez LLC",
      }),
    );
    expect(nullTypeDraft.clientBusinessName).toBeNull();
  });

  it("zero scope lines -> lineItems: [] (no synthetic 'Demolition services' row is stored)", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({ jobName: "Job", clientName: "Client", scopeLines: [] }),
    );
    expect(draft.lineItems).toEqual([]);
  });

  it("assigns sortOrder by array index on scope lines", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        scopeLines: [
          line({ name: "A", sortOrder: 99 }),
          line({ name: "B", sortOrder: 1 }),
          line({ name: "C", sortOrder: 5 }),
        ],
      }),
    );
    expect(draft.lineItems.map((l) => l.sortOrder)).toEqual([0, 1, 2]);
    expect(draft.lineItems.map((l) => l.name)).toEqual(["A", "B", "C"]);
  });

  it("breakdown CLOSED: jobSpecificCosts comes from the otherJobCostsRaw lump, otherJobCostsBreakdown is null", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        breakdownOpen: false,
        otherJobCostsRaw: "250",
        breakdown: { materialsRaw: "999", rentalsRaw: "999", subcontractorsRaw: "999", otherDirectRaw: "999" },
      }),
    );
    expect(draft.jobSpecificCosts).toBe(250);
    expect(draft.otherJobCostsBreakdown).toBeNull();
  });

  it("breakdown OPEN: jobSpecificCosts is the breakdown sum, otherJobCostsBreakdown carries the four categories", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        breakdownOpen: true,
        otherJobCostsRaw: "0",
        breakdown: {
          materialsRaw: "40",
          rentalsRaw: "20",
          subcontractorsRaw: "15",
          otherDirectRaw: "25",
        },
      }),
    );
    expect(draft.jobSpecificCosts).toBe(100);
    expect(draft.otherJobCostsBreakdown).toEqual({
      materials: 40,
      rentals: 20,
      subcontractors: 15,
      otherDirect: 25,
    });
  });

  it("quoteOverrideReason is null when quotedPrice is null", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        quotedPrice: null,
        quoteReasonChip: "Rounded",
        quoteReasonText: "",
      }),
    );
    expect(draft.quoteOverrideReason).toBeNull();
  });

  it("quoteOverrideReason is the chip label when a non-'Other…' chip is selected", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        quotedPrice: 2500,
        quoteReasonChip: "Competitive",
        quoteReasonText: "",
      }),
    );
    expect(draft.quoteOverrideReason).toBe("Competitive");
  });

  it("quoteOverrideReason is the free text when 'Other…' is selected", () => {
    const draft = wizardStateToEstimateDraft(
      baseState({
        jobName: "Job",
        clientName: "Client",
        quotedPrice: 2500,
        quoteReasonChip: "Other…",
        quoteReasonText: "Rounded for the invoice",
      }),
    );
    expect(draft.quoteOverrideReason).toBe("Rounded for the invoice");
  });
});

// ---------------------------------------------------------------
// wizardStateFromEstimateDetail
// ---------------------------------------------------------------

describe("wizardStateFromEstimateDetail", () => {
  it("with a REAL breakdown (materials/rentals/subcontractors sum > 0): breakdownOpen true, breakdown mapped verbatim from the row", () => {
    const detail = estimateDetail({
      estimate: estimateRow({ job_specific_costs: 65 }),
      financialDetails: financialDetailsRow({
        materials_cost: 40,
        rentals_cost: 20,
        subcontractors_cost: 5,
        other_direct_cost: 0,
      }),
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.breakdownOpen).toBe(true);
    expect(state.breakdown).toEqual({
      materialsRaw: "40",
      rentalsRaw: "20",
      subcontractorsRaw: "5",
      otherDirectRaw: "0",
    });
  });

  // Fix round 1 (review-caught, PINNED TEST UPDATED): `financialDetails
  // !== null` alone used to decide breakdownOpen, so this legacy
  // (financialDetails-less) case and the far more common "financialDetails
  // present but fully folded" case (next test) diverged even though both
  // have NO real breakdown to show. Both now collapse identically: the
  // breakdown fields read plain "0"s (not the folded aggregate — that
  // aggregate still lives in otherJobCostsRaw, nothing is lost), matching
  // initialWizardState's collapsed-state convention.
  it("without financialDetails (legacy row): breakdownOpen false, breakdown collapses to 0s, otherJobCostsRaw carries the aggregate", () => {
    const detail = estimateDetail({
      estimate: estimateRow({ job_specific_costs: 742.5 }),
      financialDetails: null,
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.breakdownOpen).toBe(false);
    expect(state.breakdown).toEqual({
      materialsRaw: "0",
      rentalsRaw: "0",
      subcontractorsRaw: "0",
      otherDirectRaw: "0",
    });
    expect(state.otherJobCostsRaw).toBe("742.5");
  });

  // Fix round 1 (review-caught, NEW): this is the actually-common v2 case
  // — deriveEconomics() folds a lump-only entry's whole jobSpecificCosts
  // into other_direct_cost, so `financialDetails` is NOT null but carries
  // no real breakdown (materials/rentals/subcontractors all 0). Before the
  // fix, this misread as breakdownOpen: true with the lump sitting under
  // "Other direct" on EVERY such revise — the opposite of spec §3 Step 3's
  // "collapsed by default." Same collapsed outcome as the legacy-row case.
  it("with financialDetails present but fully folded (the common v2 case): breakdownOpen collapses to false too", () => {
    const detail = estimateDetail({
      estimate: estimateRow({ job_specific_costs: 65 }),
      financialDetails: financialDetailsRow({
        materials_cost: 0,
        rentals_cost: 0,
        subcontractors_cost: 0,
        other_direct_cost: 65,
      }),
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.breakdownOpen).toBe(false);
    expect(state.breakdown).toEqual({
      materialsRaw: "0",
      rentalsRaw: "0",
      subcontractorsRaw: "0",
      otherDirectRaw: "0",
    });
    expect(state.otherJobCostsRaw).toBe("65");
  });

  it("seeds scopeLines from lineItems with stored customer_price and is_custom, sorted by sort_order", () => {
    const detail = estimateDetail({
      lineItems: [
        lineItemRow({ id: "b", name: "B", sort_order: 1, customer_price: 200, is_custom: true }),
        lineItemRow({ id: "a", name: "A", sort_order: 0, customer_price: 100, is_custom: false }),
      ],
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.scopeLines.map((l) => l.name)).toEqual(["A", "B"]);
    expect(state.scopeLines[0]).toMatchObject({ customerPrice: 100, isCustom: false, sortOrder: 0 });
    expect(state.scopeLines[1]).toMatchObject({ customerPrice: 200, isCustom: true, sortOrder: 1 });
  });

  // Final fix wave (Session 20, 2026-09-08, final-review.md Important #2,
  // ruling): revise now CARRIES the parent's line allocation instead of
  // silently re-splitting it evenly. This replaces the old "always
  // resets" test — that behavior changed by ruling; see this describe
  // block's four cases below for the full carried/uncarried matrix.

  it("priced parent whose lines DON'T sum to total_bid: carries the lines, seeds pricesTouched/quotedPrice/reason from the parent", () => {
    const detail = estimateDetail({
      estimate: estimateRow({ total_bid: 2543.51, quote_override_reason: "Competitive" }),
      lineItems: [
        lineItemRow({ id: "a", name: "A", sort_order: 0, customer_price: 2343.51 }),
        lineItemRow({ id: "b", name: "B", sort_order: 1, customer_price: 200 }),
      ],
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.pricesTouched).toBe(true);
    // Lines sum to 2543.51 == total_bid, so despite carrying the lines
    // there is no real override to seed — matches applyLineEdit's own
    // null-when-matching convention.
    expect(state.quotedPrice).toBeNull();
    expect(state.scopeLines.map((l) => l.customerPrice)).toEqual([2343.51, 200]);
    expect(state.quoteReasonChip).toBeNull();
    expect(state.quoteReasonText).toBe("");
  });

  it("priced parent whose lines sum LOWER than total_bid: carries the lines and seeds quotedPrice to the real sum + the named reason chip", () => {
    const detail = estimateDetail({
      estimate: estimateRow({ total_bid: 2543.51, quote_override_reason: "Competitive" }),
      lineItems: [
        lineItemRow({ id: "a", name: "A", sort_order: 0, customer_price: 2000 }),
      ],
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.pricesTouched).toBe(true);
    expect(state.quotedPrice).toBe(2000);
    expect(state.scopeLines).toHaveLength(1);
    expect(state.scopeLines[0].customerPrice).toBe(2000);
    expect(state.quoteReasonChip).toBe("Competitive");
    expect(state.quoteReasonText).toBe("");
  });

  it("priced parent whose stored reason isn't one of the named chips: seeds 'Other…' with the full text preserved", () => {
    const detail = estimateDetail({
      estimate: estimateRow({ total_bid: 2543.51, quote_override_reason: "Dane discounted" }),
      lineItems: [lineItemRow({ customer_price: 2000 })],
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.quotedPrice).toBe(2000);
    expect(state.quoteReasonChip).toBe("Other…");
    expect(state.quoteReasonText).toBe("Dane discounted");
  });

  it("priced parent with NO stored reason (quotedPrice non-null anyway): seeds no chip, blank text — the estimator must pick one before Review accepts it", () => {
    const detail = estimateDetail({
      estimate: estimateRow({ total_bid: 2543.51, quote_override_reason: null }),
      lineItems: [lineItemRow({ customer_price: 2000 })],
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.quotedPrice).toBe(2000);
    expect(state.quoteReasonChip).toBeNull();
    expect(state.quoteReasonText).toBe("");
  });

  it("all-zero-lines parent (or quick mode): UNCHANGED behavior — pricesTouched false, quotedPrice null, no reason, regardless of the parent's own quoted_price", () => {
    const detail = estimateDetail({
      estimate: estimateRow({ quoted_price: 2000, quote_override_reason: "Dane discounted" }),
      lineItems: [lineItemRow({ customer_price: 0 })],
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.pricesTouched).toBe(false);
    expect(state.quotedPrice).toBeNull();
    expect(state.quoteReasonChip).toBeNull();
    expect(state.quoteReasonText).toBe("");
  });

  it("no line items at all (quick-mode parent): UNCHANGED behavior — pricesTouched false, quotedPrice null", () => {
    const detail = estimateDetail({
      estimate: estimateRow({ quoted_price: 2000, quote_override_reason: "Dane discounted" }),
      lineItems: [],
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.pricesTouched).toBe(false);
    expect(state.quotedPrice).toBeNull();
  });

  it("carries the parent's job/client fields, defaulting nulls to empty strings", () => {
    const detail = estimateDetail({
      estimate: estimateRow({
        job_name: null,
        client_name: null,
        job_address: null,
        city: null,
        job_details: null,
        client_business_name: "Ramirez LLC",
        client_phone: null,
        client_email: null,
        requested_start_date: "2026-10-01",
      }),
    });
    const state = wizardStateFromEstimateDetail(detail);

    expect(state.jobName).toBe("");
    expect(state.clientName).toBe("");
    expect(state.jobAddress).toBe("");
    expect(state.city).toBe("");
    expect(state.jobDetails).toBe("");
    expect(state.clientBusinessName).toBe("Ramirez LLC");
    expect(state.clientPhone).toBe("");
    expect(state.clientEmail).toBe("");
    expect(state.requestedStartDate).toBe("2026-10-01");
  });

  it("derives markupChip from the parent's markup_pct", () => {
    const detail = estimateDetail({ estimate: estimateRow({ markup_pct: 30 }) });
    expect(wizardStateFromEstimateDetail(detail).markupChip).toBe("30");

    const detailOther = estimateDetail({ estimate: estimateRow({ markup_pct: 22 }) });
    expect(wizardStateFromEstimateDetail(detailOther).markupChip).toBe("other");
  });
});
