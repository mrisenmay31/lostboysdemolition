// ============================================================
// Lost Boys Demolition — web app — repo.ts tests
//
// estimate redesign, Session 18, 2026-09-08, spec §3 "Drafts" / §4 "Line
// items become customer lines": this is the first repo.test.ts for
// estimates/repo.ts (createEstimate/createNewVersion/listEstimates had no
// dedicated unit tests before this file — every prior repo.ts behavior was
// only exercised indirectly through validate.test.ts/map.test.ts/actions.test.ts).
// Scoped to Task L3's two new behaviors per the brief:
//   1. computeAndCreate's app-side line-sum assertion (create AND
//      new-version paths) + the create_estimate_with_items_v2 RPC's own
//      line-sum guard as a backstop, classified into a friendly
//      EstimateValidationError the same way the existing unique-violation
//      branch already does.
//   2. listEstimates' new optional `status` exact-match filter.
//
// Mocking strategy: only "@/lib/supabase/admin" (createAdminClient) and
// "@/lib/rates" (loadRatesConfig) are mocked — both are the actual I/O
// boundaries. validate.ts/map.ts/wizard.ts/pricing.ts/errors.ts/search.ts
// are all PURE (no "server-only", confirmed by reading each file's top),
// so this suite exercises the REAL computeEstimate/mapDraftToEstimatePayload
// pipeline against a fixture with the SAME inputs as map.test.ts's fixture
// (totalJobHours=34, dumpCount=1, jobSpecificCosts=65, markupPct=25) rather
// than re-mocking the engine. Fix round 1 (adversarial review, 2026-09-08):
// this is deliberately NOT map.test.ts's totalBid — see REAL_TOTAL_BID's
// own doc comment below for why those two numbers differ.
// ============================================================

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { rpcMock, fromMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  fromMock: vi.fn(),
}));
const { createAdminClientMock } = vi.hoisted(() => ({
  createAdminClientMock: vi.fn(() => ({ rpc: rpcMock, from: fromMock })),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: createAdminClientMock,
}));

const { loadRatesConfigMock } = vi.hoisted(() => ({
  loadRatesConfigMock: vi.fn(),
}));
vi.mock("@/lib/rates", () => ({
  loadRatesConfig: loadRatesConfigMock,
}));

import {
  LINE_SUM_MISMATCH_MESSAGE,
  createEstimate,
  createNewVersion,
  getEstimate,
  listEstimates,
  updateQuote,
} from "../repo";
import type { EstimateActor, EstimateDraft } from "../types";

const RATES_CONFIG = {
  rates: { laborRatePerHour: 26, overheadRatePerHour: 23, dumpRatePerLoad: 300, ccFeeRate: 0.035 },
  defaultMarkupPct: 25,
  markupFloorPct: 15,
  estimatedDumpCostPerLoad: 65,
};

const USER: EstimateActor = { id: null, name: "Dane" };

// Real computeEstimate() output for these exact inputs against
// RATES_CONFIG (verified directly against the live engine — NOT the same
// number as map.test.ts's `outputs` fixture, which is a hand-supplied
// object for testing mapDraftToEstimatePayload's pass-through behavior in
// isolation, not a value computeEstimate() actually produces for these
// inputs). Since createEstimate/createNewVersion call the REAL engine
// (only "@/lib/supabase/admin" and "@/lib/rates" are mocked in this
// suite), the line-sum fixtures below must reconcile against THIS number.
const REAL_TOTAL_BID = 2627.61;

// Draft fixture — totalJobHours=34, dumpCount=1, jobSpecificCosts=65,
// markupPct=25 against RATES_CONFIG -> totalBid = REAL_TOTAL_BID.
function buildDraft(overrides: Partial<EstimateDraft> = {}): EstimateDraft {
  return {
    jobNumber: null,
    jobName: "Jorge's Interior",
    clientName: "Jorge Ramirez",
    clientType: "Homeowner",
    clientEmail: "jorge@example.com",
    clientPhone: "555-0100",
    jobAddress: "123 Main St",
    city: "Provo",
    jobType: "Residential",
    estimateDate: "2026-09-08",
    jobDetails: "Interior demo",
    clientBusinessName: null,
    requestedStartDate: null,
    laborMethod: "total_hours",
    totalJobHours: 34,
    daysAtJob: null,
    numEmployees: null,
    dumpCount: 1,
    jobSpecificCosts: 65,
    markupPct: 25,
    otherJobCostsBreakdown: null,
    quotedPrice: null,
    quoteOverrideReason: null,
    isPathB: false,
    lineItems: [
      {
        scopeLibraryId: "11111111-1111-1111-1111-111111111111",
        name: "Interior demo",
        description: "Full interior",
        customerPrice: REAL_TOTAL_BID,
        isCustom: false,
        sortOrder: 0,
      },
    ],
    ...overrides,
  };
}

function fakeCreatedRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    estimate_number: 1500,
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
    estimate_date: "2026-09-08",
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
    total_direct: 1249,
    overhead: 782,
    profit: 507.75,
    cc_fee: 88.86,
    total_bid: REAL_TOTAL_BID,
    true_margin_pct: 19.32,
    quoted_price: null,
    quote_override_reason: null,
    source: "app",
    airtable_estimate_id: null,
    created_by: null,
    created_by_name: "Dane",
    is_path_b: false,
    ...overrides,
  };
}

beforeEach(() => {
  rpcMock.mockReset();
  fromMock.mockReset();
  createAdminClientMock.mockClear();
  loadRatesConfigMock.mockReset();
  loadRatesConfigMock.mockResolvedValue(RATES_CONFIG);
});

// ============================================================
// computeAndCreate's line-sum assertion — createEstimate (version-1) path
// ============================================================

describe("createEstimate — line-sum assertion (app-side, before the RPC)", () => {
  it("passes and calls the RPC when line prices sum to totalBid (no quotedPrice override)", async () => {
    rpcMock.mockResolvedValue({ data: fakeCreatedRow(), error: null });

    const result = await createEstimate(buildDraft(), USER);

    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(rpcMock.mock.calls[0][0]).toBe("create_estimate_with_items_v2");
    expect(result.id).toBe(fakeCreatedRow().id);
  });

  it("throws EstimateValidationError WITHOUT ever calling the RPC when line prices don't sum to totalBid", async () => {
    const mismatched = buildDraft({
      lineItems: [
        {
          scopeLibraryId: "11111111-1111-1111-1111-111111111111",
          name: "Interior demo",
          description: "Full interior",
          customerPrice: 2000,
          isCustom: false,
          sortOrder: 0,
        },
      ],
    });

    await expect(createEstimate(mismatched, USER)).rejects.toMatchObject({
      name: "EstimateValidationError",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("zero line items never triggers the guard, even though sum (0) != totalBid", async () => {
    rpcMock.mockResolvedValue({ data: fakeCreatedRow(), error: null });

    const result = await createEstimate(buildDraft({ lineItems: [] }), USER);

    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(result.id).toBe(fakeCreatedRow().id);
  });

  it("uses quotedPrice (not totalBid) as the expected sum once an override is set", async () => {
    rpcMock.mockResolvedValue({ data: fakeCreatedRow({ quoted_price: 2500 }), error: null });

    const withOverride = buildDraft({
      quotedPrice: 2500,
      quoteOverrideReason: "Rounded",
      lineItems: [
        {
          scopeLibraryId: "11111111-1111-1111-1111-111111111111",
          name: "Interior demo",
          description: "Full interior",
          customerPrice: 2500,
          isCustom: false,
          sortOrder: 0,
        },
      ],
    });

    const result = await createEstimate(withOverride, USER);

    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(result.id).toBe(fakeCreatedRow().id);
  });

  it("rejects lines summing to totalBid when a DIFFERENT quotedPrice override is set", async () => {
    // buildDraft()'s default lines sum to REAL_TOTAL_BID (== totalBid) but
    // quotedPrice is 2500 — since an override is set, the expected sum is
    // quotedPrice, not totalBid, so this must fail even though it would
    // have passed with no override.
    const withOverride = buildDraft({
      quotedPrice: 2500,
      quoteOverrideReason: "Rounded",
    });

    await expect(createEstimate(withOverride, USER)).rejects.toMatchObject({
      name: "EstimateValidationError",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });
});

// ============================================================
// computeAndCreate's line-sum assertion — createNewVersion path
// ============================================================

describe("createNewVersion — line-sum assertion applies on this path too", () => {
  function mockParentLookup(parent: { id: string; estimate_number: number; version: number }) {
    fromMock.mockImplementation((table: string) => {
      if (table !== "estimates") throw new Error(`unexpected table ${table}`);
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn(() => Promise.resolve({ data: parent, error: null })),
      };
    });
  }

  it("throws EstimateValidationError without calling the RPC when the sum mismatches", async () => {
    mockParentLookup({
      id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
      estimate_number: 1414,
      version: 1,
    });

    const mismatched = buildDraft({
      lineItems: [
        {
          scopeLibraryId: "11111111-1111-1111-1111-111111111111",
          name: "Interior demo",
          description: "Full interior",
          customerPrice: 2000,
          isCustom: false,
          sortOrder: 0,
        },
      ],
    });

    await expect(
      createNewVersion("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", mismatched, USER),
    ).rejects.toMatchObject({ name: "EstimateValidationError" });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("calls the RPC with version = parent+1 when the sum matches", async () => {
    mockParentLookup({
      id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
      estimate_number: 1414,
      version: 2,
    });
    rpcMock.mockResolvedValue({ data: fakeCreatedRow({ version: 3, estimate_number: 1414 }), error: null });

    const result = await createNewVersion("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", buildDraft(), USER);

    expect(rpcMock).toHaveBeenCalledTimes(1);
    const [, args] = rpcMock.mock.calls[0] as [string, { p_estimate: Record<string, unknown> }];
    expect(args.p_estimate.version).toBe(3);
    expect(result.version).toBe(3);
  });
});

// ============================================================
// The RPC's own line-sum guard, as a backstop — classified into a
// friendly EstimateValidationError the same way isUniqueViolationError
// already is, rather than surfacing the raw Postgres raise text.
// ============================================================

describe("create_estimate_with_items_v2's line-sum raise text — backstop classification", () => {
  it("classifies the RPC's line-sum raise text into a friendly EstimateValidationError, not the raw message", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: {
        message: `create_estimate_with_items_v2: line prices (${REAL_TOTAL_BID}) must sum to the quoted price (${REAL_TOTAL_BID})`,
      },
    });

    // Fix round 1 (adversarial review, 2026-09-08): a single exact-message
    // assertion proves BOTH that the classification fires (name) AND that
    // the raw Postgres raise text does not leak through (message equals
    // the friendly constant, not merely "does not contain" a substring of
    // the raw text — a `.catch()` callback whose own assertion throws is
    // silently swallowed by Promise rejection semantics rather than
    // failing the test, which is why this is folded into one awaited
    // `rejects` chain instead of a second unawaited-looking `.catch()`).
    await expect(createEstimate(buildDraft(), USER)).rejects.toMatchObject({
      name: "EstimateValidationError",
      message: LINE_SUM_MISMATCH_MESSAGE,
    });
  });

  it("an unrelated RPC error still surfaces as a plain Error with the raw message", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: "connection reset by peer" },
    });

    await expect(createEstimate(buildDraft(), USER)).rejects.toThrow(
      "create_estimate_with_items_v2 failed: connection reset by peer",
    );
  });
});

// ============================================================
// listEstimates — status filter
// ============================================================

describe("listEstimates — status filter", () => {
  it("applies .eq('status', status) and skips the default superseded exclusion when status is given", async () => {
    const builder = {
      select: vi.fn(() => builder),
      order: vi.fn(() => builder),
      limit: vi.fn(() => builder),
      eq: vi.fn(() => Promise.resolve({ data: [], error: null })),
      neq: vi.fn(() => builder),
    };
    fromMock.mockReturnValue(builder);

    await listEstimates({ status: "accepted" });

    expect(builder.eq).toHaveBeenCalledWith("status", "accepted");
    expect(builder.neq).not.toHaveBeenCalled();
  });

  it("keeps the default superseded exclusion when no status filter is given", async () => {
    const builder = {
      select: vi.fn(() => builder),
      order: vi.fn(() => builder),
      limit: vi.fn(() => builder),
      neq: vi.fn(() => Promise.resolve({ data: [], error: null })),
    };
    fromMock.mockReturnValue(builder);

    await listEstimates({});

    expect(builder.neq).toHaveBeenCalledWith("status", "superseded");
  });

  it("status='superseded' filters exactly to superseded rows (not silently excluded)", async () => {
    const builder = {
      select: vi.fn(() => builder),
      order: vi.fn(() => builder),
      limit: vi.fn(() => builder),
      eq: vi.fn(() => Promise.resolve({ data: [{ status: "superseded" }], error: null })),
      neq: vi.fn(() => builder),
    };
    fromMock.mockReturnValue(builder);

    const result = await listEstimates({ status: "superseded" });

    expect(builder.eq).toHaveBeenCalledWith("status", "superseded");
    expect(builder.neq).not.toHaveBeenCalled();
    expect(result).toHaveLength(1);
  });
});

// ============================================================
// getEstimate — new columns pass through select("*"), customer_price
// numeric-string coercion applies the same way as every other money column.
// ============================================================

describe("getEstimate — new columns + customer_price coercion", () => {
  function mockGetEstimateChain(opts: {
    estimateRow: Record<string, unknown>;
    lineItems?: Record<string, unknown>[];
  }) {
    const { estimateRow, lineItems = [] } = opts;
    let estimatesCalls = 0;
    fromMock.mockImplementation((table: string) => {
      if (table === "estimates") {
        estimatesCalls += 1;
        if (estimatesCalls === 1) {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            single: vi.fn(() => Promise.resolve({ data: estimateRow, error: null })),
          };
        }
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          order: vi.fn(() => Promise.resolve({ data: [estimateRow], error: null })),
        };
      }
      if (table === "estimate_line_items") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          order: vi.fn(() => Promise.resolve({ data: lineItems, error: null })),
        };
      }
      // Every other table getEstimate touches resolves to an empty/null result.
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn(() => Promise.resolve({ data: [], error: null })),
        maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
      };
    });
  }

  it("carries client_business_name/requested_start_date through and coerces customer_price to a number", async () => {
    // This is a normalizeLineItemRow coercion test, not a pricing-engine
    // test — "2543.51" here is an arbitrary numeric-string DB value with
    // no relationship to REAL_TOTAL_BID above; getEstimate/normalization
    // never calls computeEstimate.
    mockGetEstimateChain({
      estimateRow: fakeCreatedRow({
        client_business_name: "Ramirez Contracting",
        requested_start_date: "2026-10-01",
      }),
      lineItems: [
        {
          id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
          estimate_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
          scope_library_id: null,
          name: "Interior demo",
          description: "Full interior",
          labor_hours: "0",
          dump_count: "0",
          materials_cost: "0",
          sort_order: 0,
          customer_price: "2543.51",
          is_custom: false,
        },
      ],
    });

    const detail = await getEstimate("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");

    expect(detail.estimate.client_business_name).toBe("Ramirez Contracting");
    expect(detail.estimate.requested_start_date).toBe("2026-10-01");
    expect(detail.lineItems[0].customer_price).toBe(2543.51);
    expect(typeof detail.lineItems[0].customer_price).toBe("number");
    expect(detail.lineItems[0].is_custom).toBe(false);
  });
});

// ============================================================
// updateQuote — priced-lines guard (final fix wave, Session 20,
// 2026-09-08, final-review.md Important #1). Any line carrying a
// non-zero customer_price means the customer document renders THAT
// price, not quoted_price — an override here would desync the two, so
// the guard must throw BEFORE the RPC (and before the acceptance-state
// check reads anything else) whenever any line is priced, and must be a
// no-op (RPC still called) for lineless/all-zero rows.
// ============================================================

describe("updateQuote — priced-lines guard", () => {
  function mockUpdateQuoteChain(opts: {
    existing?: { total_bid: number; estimate_number: number } | null;
    lineItems?: { customer_price: number | string }[];
    accepted?: boolean;
  }) {
    const {
      existing = { total_bid: 1000, estimate_number: 1500 },
      lineItems = [],
      accepted = false,
    } = opts;

    fromMock.mockImplementation((table: string) => {
      if (table === "estimates") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn(() => Promise.resolve({ data: existing, error: null })),
        };
      }
      if (table === "estimate_line_items") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn(() => Promise.resolve({ data: lineItems, error: null })),
        };
      }
      if (table === "estimate_acceptance_state") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn(() => Promise.resolve({ data: { accepted }, error: null })),
        };
      }
      throw new Error(`unexpected table ${table}`);
    });
  }

  it("throws EstimateValidationError WITHOUT calling the RPC when any line has a non-zero customer_price", async () => {
    mockUpdateQuoteChain({ lineItems: [{ customer_price: 500 }, { customer_price: 0 }] });

    await expect(updateQuote("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", 900, "Rounded", USER)).rejects.toMatchObject({
      name: "EstimateValidationError",
      message: "Line prices are fixed on this version — revise to change the price",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("treats a numeric-string customer_price the same as a number (wire-format coercion)", async () => {
    mockUpdateQuoteChain({ lineItems: [{ customer_price: "500.00" }] });

    await expect(updateQuote("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", 900, "Rounded", USER)).rejects.toMatchObject({
      name: "EstimateValidationError",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("proceeds to the RPC when every line is all-zero (legacy rows)", async () => {
    mockUpdateQuoteChain({ lineItems: [{ customer_price: 0 }, { customer_price: 0 }] });
    rpcMock.mockResolvedValue({ data: fakeCreatedRow({ quoted_price: 900 }), error: null });

    const result = await updateQuote("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", 900, "Rounded", USER);

    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(result.quoted_price).toBe(900);
  });

  it("proceeds to the RPC when there are no line items at all (quick mode)", async () => {
    mockUpdateQuoteChain({ lineItems: [] });
    rpcMock.mockResolvedValue({ data: fakeCreatedRow({ quoted_price: 900 }), error: null });

    const result = await updateQuote("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", 900, "Rounded", USER);

    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(result.quoted_price).toBe(900);
  });
});
