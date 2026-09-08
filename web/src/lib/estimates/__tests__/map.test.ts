import { describe, expect, it } from "vitest";
import { mapDraftToEstimatePayload } from "@/lib/estimates/map";
import type { EstimateDraft } from "@/lib/estimates/types";
import { roundToCent, type EstimateOutputs } from "@/lib/pricing";
import type { RatesConfig } from "@/lib/rates";
import type { EstimateActor } from "@/lib/estimates/types";

// estimate redesign, Session 18, 2026-09-08, spec §4: `draft` no longer
// carries the six economics fields directly — `jobSpecificCosts` (the
// lump) is what deriveEconomics() (./wizard.ts) reads instead, folding
// into otherDirectCost since there's no breakdown here. This fixture's
// jobSpecificCosts (65) is deliberately the golden-master's
// expectedDumpCost value from before the redesign, so
// otherDirectCost === 65 downstream — see the financialDetails test below,
// which now asserts against deriveEconomics's real output rather than the
// old draft fields.
//
// Fix round 1 (review-caught): the pre-redesign version of this fixture
// fed otherDirectCost = 0 directly (a separate draft field back then), so
// its financialDetails literals were risk_pricing_allowance: 235,
// planned_economic_profit: 726.5, planned_profit_pct: 28.56.
// otherDirectCost is now 65 (this fixture's jobSpecificCosts, folded by
// deriveEconomics), which is a REAL cost the planning economics correctly
// now absorbs — fullyLoadedCost is 65 higher, so plannedEconomicProfit
// drops by exactly that 65 (726.5 -> 661.5) and plannedProfitPct drops
// correspondingly (28.56% -> 26.01%); riskPricingAllowance (dump-only,
// unaffected by otherDirectCost) stays 235. Hand-derived from
// computeEstimateEconomics's formulas (web/src/lib/profitability/
// estimateEconomics.ts) before pinning below — not merely asserted to
// match whatever the code currently produces.
const draft: EstimateDraft = {
  jobName: "Jorge's Interior",
  clientName: "Jorge Ramirez",
  clientType: "Homeowner",
  clientEmail: "jorge@example.com",
  clientPhone: "555-0100",
  jobAddress: "123 Main St",
  city: "Provo",
  jobType: "Residential",
  jobDetails: "Interior demo",
  clientBusinessName: null,
  requestedStartDate: null,
  laborMethod: "total_hours",
  totalJobHours: 34,
  dumpCount: 1,
  jobSpecificCosts: 65,
  markupPct: 25,
  otherJobCostsBreakdown: null,
  lineItems: [
    {
      scopeLibraryId: "11111111-1111-1111-1111-111111111111",
      name: "Interior demo",
      description: "Full interior",
      customerPrice: 2543.51,
      isCustom: false,
      sortOrder: 0,
    },
  ],
};

// Fix round F10: the real Jorge's Interior golden-master engine output
// (totalJobHours=34, dumpCount=1, markupPct=25 against DEFAULT_RATES) —
// see pricing.test.ts. ccFee/totalBid previously carried disconnected
// made-up values (89.29 / 2546.79) that happened to share the job/client
// names but not the real numbers.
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

const ratesConfig: RatesConfig = {
  rates: {
    laborRatePerHour: 26,
    overheadRatePerHour: 23,
    dumpRatePerLoad: 300,
    ccFeeRate: 0.035,
  },
  defaultMarkupPct: 25,
  markupFloorPct: 15,
  estimatedDumpCostPerLoad: 65,
};

const user: EstimateActor = { id: null, name: "Dane" };

describe("mapDraftToEstimatePayload — writer contract", () => {
  it("version-1 payload OMITS estimate_number, version, and supersedes_estimate_id entirely", () => {
    const { estimate } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);

    expect("estimate_number" in estimate).toBe(false);
    expect("version" in estimate).toBe(false);
    expect("supersedes_estimate_id" in estimate).toBe(false);
  });

  it("newVersion payload sets estimate_number, version = parent+1, and supersedes_estimate_id = parent.id", () => {
    const { estimate } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user, {
      estimateNumber: 1414,
      version: 3,
      supersedesEstimateId: "33333333-3333-3333-3333-333333333333",
    });

    expect(estimate.estimate_number).toBe(1414);
    expect(estimate.version).toBe(3);
    expect(estimate.supersedes_estimate_id).toBe("33333333-3333-3333-3333-333333333333");
  });

  it("snapshots the rate fields from RatesConfig onto the row", () => {
    const { estimate } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);

    expect(estimate.labor_rate).toBe(26);
    expect(estimate.overhead_rate).toBe(23);
    expect(estimate.dump_rate).toBe(300);
    expect(estimate.cc_fee_rate).toBe(0.035);
  });

  it("passes the 8 engine outputs through verbatim", () => {
    const { estimate } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);

    expect(estimate.labor_cost).toBe(outputs.laborCost);
    expect(estimate.dump_fees).toBe(outputs.dumpFees);
    expect(estimate.total_direct).toBe(outputs.totalDirect);
    expect(estimate.overhead).toBe(outputs.overhead);
    expect(estimate.profit).toBe(outputs.profit);
    expect(estimate.cc_fee).toBe(outputs.ccFee);
    expect(estimate.total_bid).toBe(outputs.totalBid);
    expect(estimate.true_margin_pct).toBe(outputs.trueMarginPct);
  });

  it("sets created_by / created_by_name from the passed-in user, and source = 'app'", () => {
    const { estimate } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);

    expect(estimate.created_by).toBeNull();
    expect(estimate.created_by_name).toBe(user.name);
    expect(estimate.source).toBe("app");
  });

  it("defaults is_path_b to false when the draft omits isPathB, and passes an explicit true through", () => {
    const { estimate: defaultPayload } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);
    expect(defaultPayload.is_path_b).toBe(false);

    const { estimate: pathBPayload } = mapDraftToEstimatePayload(
      { ...draft, isPathB: true },
      outputs,
      ratesConfig,
      user,
    );
    expect(pathBPayload.is_path_b).toBe(true);
  });

  it("maps the two new redesign columns (client_business_name, requested_start_date), defaulting null omissions", () => {
    const { estimate: withoutThem } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);
    expect(withoutThem.client_business_name).toBeNull();
    expect(withoutThem.requested_start_date).toBeNull();

    const { estimate: withThem } = mapDraftToEstimatePayload(
      { ...draft, clientBusinessName: "Ramirez LLC", requestedStartDate: "2026-10-01" },
      outputs,
      ratesConfig,
      user,
    );
    expect(withThem.client_business_name).toBe("Ramirez LLC");
    expect(withThem.requested_start_date).toBe("2026-10-01");
  });

  it("maps header fields to snake_case, defaulting absent optionals to null", () => {
    const minimalDraft: EstimateDraft = {
      clientBusinessName: null,
      requestedStartDate: null,
      laborMethod: "days_employees",
      daysAtJob: 2,
      numEmployees: 3,
      dumpCount: 0,
      jobSpecificCosts: 0,
      markupPct: 25,
      otherJobCostsBreakdown: null,
      lineItems: [],
    };

    const { estimate, lineItems } = mapDraftToEstimatePayload(
      minimalDraft,
      outputs,
      ratesConfig,
      user,
    );

    expect(estimate.job_number).toBeNull();
    expect(estimate.job_name).toBeNull();
    expect(estimate.client_name).toBeNull();
    expect(estimate.client_type).toBeNull();
    expect(estimate.job_type).toBeNull();
    expect(estimate.client_business_name).toBeNull();
    expect(estimate.requested_start_date).toBeNull();
    expect(estimate.labor_method).toBe("days_employees");
    expect(estimate.days_at_job).toBe(2);
    expect(estimate.num_employees).toBe(3);
    expect(estimate.quoted_price).toBeNull();
    expect(estimate.quote_override_reason).toBeNull();
    expect(estimate.is_path_b).toBe(false);
    expect(lineItems).toEqual([]);
  });

  it("maps line items to snake_case (customer_price/is_custom), zeroing the retired hours/dumps/materials columns, defaulting sortOrder to array index when absent", () => {
    const { lineItems } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);

    expect(lineItems).toHaveLength(1);
    expect(lineItems[0]).toMatchObject({
      scope_library_id: "11111111-1111-1111-1111-111111111111",
      name: "Interior demo",
      description: "Full interior",
      customer_price: 2543.51,
      is_custom: false,
      sort_order: 0,
      labor_hours: 0,
      dump_count: 0,
      materials_cost: 0,
    });
  });

  it("cent-rounds customer_price on each line item", () => {
    const { lineItems } = mapDraftToEstimatePayload(
      {
        ...draft,
        lineItems: [{ name: "Noisy line", customerPrice: 100.005, isCustom: true, sortOrder: 0 }],
      },
      outputs,
      ratesConfig,
      user,
    );
    expect(lineItems[0].customer_price).toBe(roundToCent(100.005));
  });

  it("only sets a `status` key on the payload when the draft specifies one", () => {
    const { estimate: withoutStatus } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);
    expect("status" in withoutStatus).toBe(false);

    const { estimate: withStatus } = mapDraftToEstimatePayload(
      { ...draft, status: "sent" },
      outputs,
      ratesConfig,
      user,
    );
    expect(withStatus.status).toBe("sent");
  });
});

describe("mapDraftToEstimatePayload — financialDetails via deriveEconomics (estimate redesign, Session 18)", () => {
  it("with no breakdown, folds jobSpecificCosts into other_direct_cost and zeros the other three categories", () => {
    const { financialDetails } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);

    expect(financialDetails.materials_cost).toBe(0);
    expect(financialDetails.rentals_cost).toBe(0);
    expect(financialDetails.subcontractors_cost).toBe(0);
    expect(financialDetails.other_direct_cost).toBe(draft.jobSpecificCosts);
    // expectedDumpCost = dumpCount * estimatedDumpCostPerLoad = 1 * 65
    expect(financialDetails.expected_dump_cost).toBe(65);
    // expectedProcessingCost = outputs.ccFee
    expect(financialDetails.expected_processing_cost).toBe(outputs.ccFee);
  });

  it("uses ratesConfig.estimatedDumpCostPerLoad, not the 65 default, for expected_dump_cost (fix round 1)", () => {
    const { financialDetails } = mapDraftToEstimatePayload(
      draft,
      outputs,
      { ...ratesConfig, estimatedDumpCostPerLoad: 80 },
      user,
    );
    // dumpCount (1) * 80, proving the live rates config value is passed
    // through to deriveEconomics rather than its 65 default.
    expect(financialDetails.expected_dump_cost).toBe(80);
  });

  it("with a breakdown present, maps each of the four categories straight across instead of folding", () => {
    const breakdownDraft: EstimateDraft = {
      ...draft,
      jobSpecificCosts: 100,
      otherJobCostsBreakdown: { materials: 40, rentals: 20, subcontractors: 15, otherDirect: 25 },
    };
    const { financialDetails } = mapDraftToEstimatePayload(breakdownDraft, outputs, ratesConfig, user);

    expect(financialDetails.materials_cost).toBe(40);
    expect(financialDetails.rentals_cost).toBe(20);
    expect(financialDetails.subcontractors_cost).toBe(15);
    expect(financialDetails.other_direct_cost).toBe(25);
  });

  it("computes every financialDetails field via computeEstimateEconomics, pinned by hand (fix round 1)", () => {
    const { financialDetails } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);

    // Every field, not a subset — see the fixture comment above for the
    // hand-derivation of risk_pricing_allowance/planned_economic_profit/
    // planned_profit_pct against otherDirectCost=65 (this fixture's
    // jobSpecificCosts, folded by deriveEconomics).
    expect(financialDetails).toEqual({
      formula_version: "economic-v1",
      productive_hours: outputs.effectiveHours,
      operational_labor_cost: outputs.laborCost,
      materials_cost: 0,
      rentals_cost: 0,
      expected_dump_cost: 65,
      subcontractors_cost: 0,
      other_direct_cost: 65,
      allocated_overhead: outputs.overhead,
      expected_processing_cost: outputs.ccFee,
      risk_pricing_allowance: 235,
      markup_amount: outputs.profit,
      processing_pricing_allowance: outputs.ccFee,
      discount_amount: 0,
      customer_price: 2543.51,
      planned_economic_profit: 661.5,
      planned_profit_pct: 26.01,
    });
  });

  it("never folds expectedDumpCost/expectedProcessingCost into jobSpecificCosts (estimate.job_specific_costs unaffected)", () => {
    const { estimate } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);
    // draft.jobSpecificCosts is passed through verbatim — this proves the
    // two derived "expected*" cost fields never leak into the
    // pricing-engine input the estimate row's own job_specific_costs
    // column carries.
    expect(estimate.job_specific_costs).toBe(draft.jobSpecificCosts);
  });

  it("cent-rounds a noisy breakdown before calling computeEstimateEconomics (precondition, review handoff #1)", () => {
    const noisyDraft: EstimateDraft = {
      ...draft,
      jobSpecificCosts: 100,
      otherJobCostsBreakdown: {
        materials: 10.005,
        rentals: 0.001,
        subcontractors: 0,
        otherDirect: 0,
      },
      quotedPrice: 2000.006,
      quoteOverrideReason: "rounding-noise test",
    };

    const { estimate, financialDetails } = mapDraftToEstimatePayload(noisyDraft, outputs, ratesConfig, user);

    expect(financialDetails.materials_cost).toBe(roundToCent(10.005));
    expect(financialDetails.rentals_cost).toBe(roundToCent(0.001));
    expect(financialDetails.customer_price).toBe(roundToCent(2000.006));
    // Fix round F11: estimate.quoted_price must round the SAME way
    // customer_price does — previously this column carried the raw,
    // unrounded draft value and could read a cent apart from
    // customer_price for the exact same override.
    expect(estimate.quoted_price).toBe(roundToCent(2000.006));
  });

  it("passes a null quotedPrice through as customerPrice = calculatedBid (no discount)", () => {
    const { financialDetails } = mapDraftToEstimatePayload(draft, outputs, ratesConfig, user);
    expect(financialDetails.customer_price).toBe(outputs.totalBid);
    expect(financialDetails.discount_amount).toBe(0);
  });

  it("records a positive discount_amount when quotedPrice is below the calculated bid", () => {
    const discountedDraft: EstimateDraft = {
      ...draft,
      quotedPrice: 2000,
      quoteOverrideReason: "repeat customer",
    };
    const { financialDetails } = mapDraftToEstimatePayload(discountedDraft, outputs, ratesConfig, user);

    expect(financialDetails.customer_price).toBe(2000);
    expect(financialDetails.discount_amount).toBe(roundToCent(outputs.totalBid - 2000));
  });
});
