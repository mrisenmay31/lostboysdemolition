import { describe, expect, it } from "vitest";
import {
  validateEstimateDraft,
  validatePlannedProfitPctBounds,
  validateQuoteOverride,
} from "@/lib/estimates/validate";
import type { EstimateDraft } from "@/lib/estimates/types";

function baseQuickDraft(overrides: Partial<EstimateDraft> = {}): EstimateDraft {
  return {
    jobName: "Test Job",
    clientName: "Test Client",
    clientType: "Homeowner",
    clientBusinessName: null,
    requestedStartDate: null,
    laborMethod: "total_hours",
    totalJobHours: 20,
    dumpCount: 1,
    jobSpecificCosts: 100,
    markupPct: 25,
    otherJobCostsBreakdown: null,
    lineItems: [],
    ...overrides,
  };
}

describe("validateEstimateDraft — quick mode (no line items)", () => {
  it("accepts a valid total_hours draft with no line items", () => {
    const result = validateEstimateDraft(baseQuickDraft());
    expect(result.success).toBe(true);
  });

  it("accepts a valid days_employees draft with no line items", () => {
    const result = validateEstimateDraft(
      baseQuickDraft({
        laborMethod: "days_employees",
        totalJobHours: null,
        daysAtJob: 2,
        numEmployees: 3,
      }),
    );
    expect(result.success).toBe(true);
  });

  it("rejects total_hours draft missing totalJobHours", () => {
    const result = validateEstimateDraft(baseQuickDraft({ totalJobHours: null }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes("totalJobHours"))).toBe(true);
    }
  });

  it("rejects days_employees draft missing daysAtJob or numEmployees", () => {
    const result = validateEstimateDraft(
      baseQuickDraft({ laborMethod: "days_employees", totalJobHours: null }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes("daysAtJob"))).toBe(true);
      expect(result.errors.some((e) => e.includes("numEmployees"))).toBe(true);
    }
  });

  it("rejects an unknown/garbage input entirely", () => {
    const result = validateEstimateDraft({ nope: true });
    expect(result.success).toBe(false);
  });
});

describe("validateEstimateDraft — new nullable fields (estimate redesign, Session 18)", () => {
  it("accepts clientBusinessName and requestedStartDate as non-null strings", () => {
    const result = validateEstimateDraft(
      baseQuickDraft({ clientBusinessName: "Ramirez LLC", requestedStartDate: "2026-10-01" }),
    );
    expect(result.success).toBe(true);
    expect(result.success && result.data.clientBusinessName).toBe("Ramirez LLC");
    expect(result.success && result.data.requestedStartDate).toBe("2026-10-01");
  });

  it("requestedStartDate null is ok (no known start date yet)", () => {
    const result = validateEstimateDraft(baseQuickDraft({ requestedStartDate: null }));
    expect(result.success).toBe(true);
  });

  // Fix round 2 (review-caught): fix round 1 added the regex but never
  // added the rejection test proving it actually fires.
  it("rejects requestedStartDate in MM/DD/YYYY form", () => {
    const result = validateEstimateDraft(baseQuickDraft({ requestedStartDate: "10/01/2026" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes("requestedStartDate must be YYYY-MM-DD"))).toBe(
        true,
      );
    }
  });

  it("rejects requestedStartDate missing zero-padding (2026-1-1)", () => {
    const result = validateEstimateDraft(baseQuickDraft({ requestedStartDate: "2026-1-1" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes("requestedStartDate must be YYYY-MM-DD"))).toBe(
        true,
      );
    }
  });
});

// ============================================================
// estimateDate — final fix wave, Session 20, 2026-09-08, final-review.md
// Minor #8. baseQuickDraft above never sets estimateDate at all (the
// omitted-field/undefined case), and that continues to pass every other
// test in this file unmodified — proof the regex doesn't break the
// common "field not supplied" shape .nullish() already covered.
// ============================================================

describe("validateEstimateDraft — estimateDate (final fix wave, Session 20)", () => {
  it("accepts a valid YYYY-MM-DD estimateDate", () => {
    const result = validateEstimateDraft(baseQuickDraft({ estimateDate: "2026-09-08" }));
    expect(result.success).toBe(true);
    expect(result.success && result.data.estimateDate).toBe("2026-09-08");
  });

  it("accepts an empty string (unlike requestedStartDate, this field's source is always a plain string, never null, from the wizard)", () => {
    const result = validateEstimateDraft(baseQuickDraft({ estimateDate: "" }));
    expect(result.success).toBe(true);
  });

  it("accepts null", () => {
    const result = validateEstimateDraft(baseQuickDraft({ estimateDate: null }));
    expect(result.success).toBe(true);
  });

  it("rejects estimateDate in MM/DD/YYYY form", () => {
    const result = validateEstimateDraft(baseQuickDraft({ estimateDate: "09/08/2026" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes("estimateDate must be YYYY-MM-DD"))).toBe(true);
    }
  });

  it("rejects estimateDate missing zero-padding (2026-9-8)", () => {
    const result = validateEstimateDraft(baseQuickDraft({ estimateDate: "2026-9-8" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes("estimateDate must be YYYY-MM-DD"))).toBe(true);
    }
  });
});

describe("validateEstimateDraft — otherJobCostsBreakdown reconciliation (estimate redesign, Session 18)", () => {
  it("accepts a draft with no breakdown at all (lump-only entry)", () => {
    const result = validateEstimateDraft(baseQuickDraft({ jobSpecificCosts: 250, otherJobCostsBreakdown: null }));
    expect(result.success).toBe(true);
  });

  it("accepts a breakdown that sums exactly to jobSpecificCosts", () => {
    const result = validateEstimateDraft(
      baseQuickDraft({
        jobSpecificCosts: 100,
        otherJobCostsBreakdown: { materials: 40, rentals: 20, subcontractors: 15, otherDirect: 25 },
      }),
    );
    expect(result.success).toBe(true);
  });

  it("accepts a breakdown mismatch within the 0.01 epsilon (float noise)", () => {
    const result = validateEstimateDraft(
      baseQuickDraft({
        jobSpecificCosts: 100,
        otherJobCostsBreakdown: { materials: 40.005, rentals: 20, subcontractors: 15, otherDirect: 25 },
      }),
    );
    expect(result.success).toBe(true);
  });

  it("rejects a breakdown that does not sum to jobSpecificCosts", () => {
    const result = validateEstimateDraft(
      baseQuickDraft({
        jobSpecificCosts: 100,
        otherJobCostsBreakdown: { materials: 40, rentals: 20, subcontractors: 15, otherDirect: 10 },
      }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes("otherJobCostsBreakdown"))).toBe(true);
    }
  });

  it("rejects a negative category within the breakdown", () => {
    const result = validateEstimateDraft(
      baseQuickDraft({
        jobSpecificCosts: 100,
        otherJobCostsBreakdown: { materials: -1, rentals: 20, subcontractors: 15, otherDirect: 66 },
      }),
    );
    expect(result.success).toBe(false);
  });
});

describe("lineItemDraftSchema — currency-in-text rule (estimate redesign, Session 18, spec §4 'No pricing in scope text')", () => {
  function draftWithLine(overrides: { name?: string; description?: string }) {
    return baseQuickDraft({
      lineItems: [
        {
          name: "Interior demo",
          description: "Full interior",
          customerPrice: 500,
          isCustom: false,
          sortOrder: 0,
          ...overrides,
        },
      ],
    });
  }

  it("rejects a line name containing a dollar sign amount", () => {
    const result = validateEstimateDraft(draftWithLine({ name: "Demo for $500" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes("must not contain a currency amount"))).toBe(true);
    }
  });

  it("rejects a line description containing a dollar sign amount", () => {
    const result = validateEstimateDraft(draftWithLine({ description: "Quoted at $1,200 total" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes("must not contain a currency amount"))).toBe(true);
    }
  });

  it("rejects the '$ 12' spacing variant (space between $ and the digit)", () => {
    const result = validateEstimateDraft(draftWithLine({ name: "Extra haul $ 12" }));
    expect(result.success).toBe(false);
  });

  it("rejects '12 dollars' written out", () => {
    const result = validateEstimateDraft(draftWithLine({ name: "Add-on, 12 dollars" }));
    expect(result.success).toBe(false);
  });

  it("rejects '12.50 usd'", () => {
    const result = validateEstimateDraft(draftWithLine({ description: "Materials 12.50 usd" }));
    expect(result.success).toBe(false);
  });

  it("accepts clean scope text with no currency amount", () => {
    const result = validateEstimateDraft(
      draftWithLine({ name: "Interior demo", description: "Remove drywall and haul debris" }),
    );
    expect(result.success).toBe(true);
  });

  it("accepts a plain number that isn't a currency amount (e.g. a unit count)", () => {
    const result = validateEstimateDraft(draftWithLine({ description: "12 windows removed" }));
    expect(result.success).toBe(true);
  });

  it("rejects a negative customerPrice on a line item", () => {
    const draft = baseQuickDraft({
      lineItems: [
        { name: "Interior demo", customerPrice: -1, isCustom: false, sortOrder: 0 },
      ],
    });
    const result = validateEstimateDraft(draft);
    expect(result.success).toBe(false);
  });
});

describe("validateEstimateDraft — HARD REQUIREMENT: negative-input rejection", () => {
  it.each([
    ["totalJobHours", { totalJobHours: -1 }],
    ["dumpCount (header)", { dumpCount: -1 }],
    ["jobSpecificCosts", { jobSpecificCosts: -1 }],
    ["markupPct", { markupPct: -1 }],
    ["quotedPrice", { quotedPrice: -1 }],
  ])("rejects negative header field: %s", (_label, overrides) => {
    const result = validateEstimateDraft(baseQuickDraft(overrides as Partial<EstimateDraft>));
    expect(result.success).toBe(false);
  });

  it("rejects negative daysAtJob / numEmployees in days_employees mode", () => {
    const daysResult = validateEstimateDraft(
      baseQuickDraft({
        laborMethod: "days_employees",
        totalJobHours: null,
        daysAtJob: -1,
        numEmployees: 3,
      }),
    );
    expect(daysResult.success).toBe(false);

    const empResult = validateEstimateDraft(
      baseQuickDraft({
        laborMethod: "days_employees",
        totalJobHours: null,
        daysAtJob: 2,
        numEmployees: -3,
      }),
    );
    expect(empResult.success).toBe(false);
  });
});

describe("validateEstimateDraft — isPathB", () => {
  it("defaults isPathB to false and passes an explicit true through", () => {
    const base = baseQuickDraft();
    const result = validateEstimateDraft(base);
    expect(result.success).toBe(true);
    expect(result.success && result.data.isPathB).toBe(false);

    const trueResult = validateEstimateDraft({ ...base, isPathB: true });
    expect(trueResult.success).toBe(true);
    expect(trueResult.success && trueResult.data.isPathB).toBe(true);
  });
});

describe("validateQuoteOverride — override-reason rule", () => {
  it("passes when quotedPrice is null/undefined (no override at all)", () => {
    expect(validateQuoteOverride(null, 1000, null).ok).toBe(true);
    expect(validateQuoteOverride(undefined, 1000, undefined).ok).toBe(true);
  });

  it("passes when quotedPrice equals totalBid, regardless of reason", () => {
    expect(validateQuoteOverride(1000, 1000, null).ok).toBe(true);
    expect(validateQuoteOverride(1000, 1000, "").ok).toBe(true);
  });

  it("passes equal comparison after 2dp rounding (float noise)", () => {
    expect(validateQuoteOverride(1022.0600000001, 1022.06, null).ok).toBe(true);
  });

  it("fails when quotedPrice differs from totalBid and reason is missing/blank", () => {
    expect(validateQuoteOverride(900, 1000, null).ok).toBe(false);
    expect(validateQuoteOverride(900, 1000, undefined).ok).toBe(false);
    expect(validateQuoteOverride(900, 1000, "   ").ok).toBe(false);
  });

  it("passes when quotedPrice differs from totalBid and a non-blank reason is given", () => {
    const result = validateQuoteOverride(900, 1000, "Dane discounted for repeat client");
    expect(result.ok).toBe(true);
  });
});

describe("validatePlannedProfitPctBounds — review handoff #2 (numeric(7,2) storage bound)", () => {
  it("passes an ordinary planned profit pct", () => {
    expect(validatePlannedProfitPctBounds(28.56).ok).toBe(true);
    expect(validatePlannedProfitPctBounds(-15).ok).toBe(true);
    expect(validatePlannedProfitPctBounds(0).ok).toBe(true);
  });

  it("passes exactly at the ±99999.99 boundary", () => {
    expect(validatePlannedProfitPctBounds(99999.99).ok).toBe(true);
    expect(validatePlannedProfitPctBounds(-99999.99).ok).toBe(true);
  });

  it("rejects a value just over the boundary, with a clear error naming the value", () => {
    const result = validatePlannedProfitPctBounds(100000);
    expect(result.ok).toBe(false);
    expect(result.error).toContain("100000");
  });

  it("rejects a large negative value (a tiny quote against a real cost base)", () => {
    // e.g. a $1 quote against a $10,000 fully-loaded cost: plannedEconomicProfit
    // -9999, plannedProfitPct -999900% — a real planning scenario the numeric(7,2)
    // column simply cannot store.
    const result = validatePlannedProfitPctBounds(-999900);
    expect(result.ok).toBe(false);
  });

  it("rejects NaN/Infinity", () => {
    expect(validatePlannedProfitPctBounds(Number.NaN).ok).toBe(false);
    expect(validatePlannedProfitPctBounds(Number.POSITIVE_INFINITY).ok).toBe(false);
    expect(validatePlannedProfitPctBounds(Number.NEGATIVE_INFINITY).ok).toBe(false);
  });
});
