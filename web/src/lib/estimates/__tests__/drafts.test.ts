// ============================================================
// Lost Boys Demolition — web app — estimate_drafts repo tests
//
// estimate redesign, Session 18, 2026-09-08, spec §3 "Drafts". Same
// mocking posture as repo.test.ts: only "@/lib/supabase/admin" is mocked
// (drafts.ts's sole I/O boundary) — "./repo" (for EstimateValidationError)
// and "./ids" (isValidEstimateId) are pulled in for real, both pure enough
// to load safely under "server-only" stubbed.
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

// loadRatesConfig is never called by drafts.ts, but importing "./repo" for
// EstimateValidationError transitively imports "@/lib/rates" — stub it the
// same way repo.test.ts does so its "server-only" import never actually
// resolves a real Supabase client.
const { loadRatesConfigMock } = vi.hoisted(() => ({
  loadRatesConfigMock: vi.fn(),
}));
vi.mock("@/lib/rates", () => ({
  loadRatesConfig: loadRatesConfigMock,
}));

import {
  classifyDraftRpcError,
  discardDraft,
  getDraft,
  getDraftAny,
  listDrafts,
  markDraftPromoted,
  upsertDraft,
} from "../drafts";
import { initialWizardState } from "../wizard";

const VALID_ID = "11111111-1111-1111-1111-111111111111";
const OTHER_VALID_ID = "22222222-2222-2222-2222-222222222222";

const wizardState = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });

function draftRow(overrides: Record<string, unknown> = {}) {
  return {
    id: VALID_ID,
    created_by_name: "Dane",
    job_name: "Jorge's Interior",
    current_step: 1,
    payload: wizardState,
    promoted_estimate_id: null,
    discarded_at: null,
    created_at: "2026-09-08T00:00:00Z",
    updated_at: "2026-09-08T00:00:00Z",
    ...overrides,
  };
}

beforeEach(() => {
  rpcMock.mockReset();
  fromMock.mockReset();
  createAdminClientMock.mockClear();
});

// ============================================================
// upsertDraft
// ============================================================

describe("upsertDraft", () => {
  it("insert path (id null): calls upsert_estimate_draft with p_id null and returns the row", async () => {
    rpcMock.mockResolvedValue({ data: draftRow(), error: null });

    const result = await upsertDraft({ id: null, payload: wizardState, step: 1 }, "Dane");

    expect(rpcMock).toHaveBeenCalledWith("upsert_estimate_draft", {
      p_id: null,
      p_payload: wizardState,
      p_step: 1,
      p_actor_name: "Dane",
    });
    expect(result).toEqual(draftRow());
  });

  it("update path: passes the given id, step, and actor name through", async () => {
    rpcMock.mockResolvedValue({ data: draftRow({ current_step: 2 }), error: null });

    await upsertDraft({ id: VALID_ID, payload: wizardState, step: 2 }, "Jackson");

    expect(rpcMock).toHaveBeenCalledWith("upsert_estimate_draft", {
      p_id: VALID_ID,
      p_payload: wizardState,
      p_step: 2,
      p_actor_name: "Jackson",
    });
  });

  it("rejects a malformed id BEFORE ever calling the RPC", async () => {
    await expect(
      upsertDraft({ id: "not-a-uuid", payload: wizardState, step: 1 }, "Dane"),
    ).rejects.toMatchObject({ name: "EstimateValidationError" });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("classifies an 'is discarded' RPC raise into a friendly EstimateValidationError", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: `upsert_estimate_draft: draft ${VALID_ID} is discarded` },
    });

    await expect(
      upsertDraft({ id: VALID_ID, payload: wizardState, step: 1 }, "Dane"),
    ).rejects.toMatchObject({
      name: "EstimateValidationError",
      message: "This draft has been discarded.",
    });
  });

  it("classifies an 'is promoted' RPC raise into a friendly EstimateValidationError", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: `upsert_estimate_draft: draft ${VALID_ID} is promoted` },
    });

    await expect(
      upsertDraft({ id: VALID_ID, payload: wizardState, step: 1 }, "Dane"),
    ).rejects.toMatchObject({
      name: "EstimateValidationError",
      message: "This draft has already become a saved estimate.",
    });
  });

  it("classifies a 'not found' RPC raise into a friendly EstimateValidationError", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: `upsert_estimate_draft: draft ${VALID_ID} not found` },
    });

    await expect(
      upsertDraft({ id: VALID_ID, payload: wizardState, step: 1 }, "Dane"),
    ).rejects.toMatchObject({ name: "EstimateValidationError", message: "Draft not found." });
  });

  it("falls back to a plain Error carrying the raw message for an unrecognized RPC failure", async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: "connection reset by peer" } });

    await expect(upsertDraft({ id: VALID_ID, payload: wizardState, step: 1 }, "Dane")).rejects.toThrow(
      "upsert_estimate_draft failed: connection reset by peer",
    );
  });
});

// ============================================================
// getDraft
// ============================================================

function selectChain(result: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    maybeSingle: vi.fn(() => Promise.resolve(result)),
  };
  return builder;
}

describe("getDraft", () => {
  it("returns the row when found, not discarded, not promoted", async () => {
    fromMock.mockReturnValue(selectChain({ data: draftRow(), error: null }));

    expect(await getDraft(VALID_ID)).toEqual(draftRow());
  });

  it("returns null when no row is found", async () => {
    fromMock.mockReturnValue(selectChain({ data: null, error: null }));

    expect(await getDraft(VALID_ID)).toBeNull();
  });

  it("returns null when the row is discarded — the resume page treats it as gone", async () => {
    fromMock.mockReturnValue(
      selectChain({ data: draftRow({ discarded_at: "2026-09-08T01:00:00Z" }), error: null }),
    );

    expect(await getDraft(VALID_ID)).toBeNull();
  });

  it("returns null when the row is promoted — the resume page treats it as gone", async () => {
    fromMock.mockReturnValue(
      selectChain({ data: draftRow({ promoted_estimate_id: OTHER_VALID_ID }), error: null }),
    );

    expect(await getDraft(VALID_ID)).toBeNull();
  });

  it("rejects a malformed id WITHOUT querying", async () => {
    await expect(getDraft("not-a-uuid")).rejects.toMatchObject({ name: "EstimateValidationError" });
    expect(fromMock).not.toHaveBeenCalled();
  });

  it("throws a plain Error when the query itself fails", async () => {
    fromMock.mockReturnValue(selectChain({ data: null, error: { message: "connection reset" } }));

    await expect(getDraft(VALID_ID)).rejects.toThrow("getDraft: query failed: connection reset");
  });
});

// ============================================================
// getDraftAny (fix round 1, adversarial review, C2)
// ============================================================

describe("getDraftAny", () => {
  it("returns the row when found, not discarded, not promoted", async () => {
    fromMock.mockReturnValue(selectChain({ data: draftRow(), error: null }));

    expect(await getDraftAny(VALID_ID)).toEqual(draftRow());
  });

  it("returns the row AS-IS when promoted — unlike getDraft, does not collapse to null", async () => {
    const promoted = draftRow({ promoted_estimate_id: OTHER_VALID_ID });
    fromMock.mockReturnValue(selectChain({ data: promoted, error: null }));

    expect(await getDraftAny(VALID_ID)).toEqual(promoted);
  });

  it("returns the row AS-IS when discarded — unlike getDraft, does not collapse to null", async () => {
    const discarded = draftRow({ discarded_at: "2026-09-08T01:00:00Z" });
    fromMock.mockReturnValue(selectChain({ data: discarded, error: null }));

    expect(await getDraftAny(VALID_ID)).toEqual(discarded);
  });

  it("returns null when no row is found", async () => {
    fromMock.mockReturnValue(selectChain({ data: null, error: null }));

    expect(await getDraftAny(VALID_ID)).toBeNull();
  });

  it("returns null (not a throw) for a malformed id, WITHOUT querying", async () => {
    expect(await getDraftAny("not-a-uuid")).toBeNull();
    expect(fromMock).not.toHaveBeenCalled();
  });

  it("throws a plain Error when the query itself fails", async () => {
    fromMock.mockReturnValue(selectChain({ data: null, error: { message: "connection reset" } }));

    await expect(getDraftAny(VALID_ID)).rejects.toThrow("getDraftAny: query failed: connection reset");
  });
});

// ============================================================
// listDrafts
// ============================================================

function listChain(result: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    is: vi.fn(() => builder),
    order: vi.fn(() => builder),
    limit: vi.fn(() => Promise.resolve(result)),
  };
  return builder;
}

// Final fix wave (Session 20, 2026-09-08, final-review.md Important #3,
// ruling): listDrafts DEGRADES instead of throwing when more in-progress
// drafts exist than it displays — the old fix-round-1 "cap at 1000, throw
// when the cap is hit" contract made this a live denial-of-service
// surface, since saveDraftAction is reachable from the network-open,
// no-login estimator page and estimates/page.tsx `await`s listDrafts()
// on every render. The query now asks for `limit + 1` rows and returns
// `{ rows, truncated }` — `truncated` is whether that `+1` row came back.
function manyDraftRows(count: number): ReturnType<typeof draftRow>[] {
  return Array.from({ length: count }, (_, i) => draftRow({ id: `row-${i}` }));
}

describe("listDrafts", () => {
  it("queries .limit(limit + 1) — one more than the display limit — filters to not-discarded/not-promoted, newest first", async () => {
    const builder = listChain({ data: [draftRow()], error: null });
    fromMock.mockReturnValue(builder);

    const result = await listDrafts();

    expect(result).toEqual({ rows: [draftRow()], truncated: false });
    expect(builder.is).toHaveBeenCalledWith("discarded_at", null);
    expect(builder.is).toHaveBeenCalledWith("promoted_estimate_id", null);
    expect(builder.order).toHaveBeenCalledWith("updated_at", { ascending: false });
    expect(builder.limit).toHaveBeenCalledWith(101);
  });

  it("exactly `limit` real rows: not truncated, all returned", async () => {
    fromMock.mockReturnValue(listChain({ data: manyDraftRows(100), error: null }));

    const result = await listDrafts();

    expect(result.rows).toHaveLength(100);
    expect(result.truncated).toBe(false);
  });

  it("NEVER throws when there are more drafts than the display limit — degrades with truncated: true instead", async () => {
    // 3 rows queried at limit=2 means the query asked for limit+1=3 and
    // got all 3 back — one more than fits, so truncated must be true and
    // only the newest 2 (the query's own ordering) are returned.
    fromMock.mockReturnValue(listChain({ data: manyDraftRows(3), error: null }));

    const result = await listDrafts(2);

    expect(result.rows).toHaveLength(2);
    expect(result.truncated).toBe(true);
  });

  it("does not report truncated when well under the limit", async () => {
    fromMock.mockReturnValue(listChain({ data: [draftRow()], error: null }));

    const result = await listDrafts(5);

    expect(result.rows).toHaveLength(1);
    expect(result.truncated).toBe(false);
  });

  it("slices the result down to the caller's display limit", async () => {
    fromMock.mockReturnValue(listChain({ data: manyDraftRows(5), error: null }));

    const result = await listDrafts(2);

    expect(result.rows).toHaveLength(2);
    expect(result.truncated).toBe(true);
  });

  it("throws a plain Error when the query itself fails (an actual DB error, not a volume degrade)", async () => {
    fromMock.mockReturnValue(listChain({ data: null, error: { message: "connection reset" } }));

    await expect(listDrafts()).rejects.toThrow("listDrafts: query failed: connection reset");
  });
});

// ============================================================
// discardDraft
// ============================================================

describe("discardDraft", () => {
  it("calls discard_estimate_draft with p_id and p_actor_name", async () => {
    rpcMock.mockResolvedValue({
      data: draftRow({ discarded_at: "2026-09-08T01:00:00Z" }),
      error: null,
    });

    const result = await discardDraft(VALID_ID, "Dane");

    expect(rpcMock).toHaveBeenCalledWith("discard_estimate_draft", {
      p_id: VALID_ID,
      p_actor_name: "Dane",
    });
    expect(result.discarded_at).not.toBeNull();
  });

  it("rejects a malformed id BEFORE ever calling the RPC", async () => {
    await expect(discardDraft("not-a-uuid", "Dane")).rejects.toMatchObject({
      name: "EstimateValidationError",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("classifies an 'is promoted' RPC raise", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: `discard_estimate_draft: draft ${VALID_ID} is promoted` },
    });

    await expect(discardDraft(VALID_ID, "Dane")).rejects.toMatchObject({
      name: "EstimateValidationError",
      message: "This draft has already become a saved estimate.",
    });
  });
});

// ============================================================
// markDraftPromoted
// ============================================================

describe("markDraftPromoted", () => {
  it("calls mark_estimate_draft_promoted with p_id and p_estimate_id", async () => {
    rpcMock.mockResolvedValue({
      data: draftRow({ promoted_estimate_id: OTHER_VALID_ID }),
      error: null,
    });

    const result = await markDraftPromoted(VALID_ID, OTHER_VALID_ID);

    expect(rpcMock).toHaveBeenCalledWith("mark_estimate_draft_promoted", {
      p_id: VALID_ID,
      p_estimate_id: OTHER_VALID_ID,
    });
    expect(result.promoted_estimate_id).toBe(OTHER_VALID_ID);
  });

  it("rejects a malformed draft id BEFORE ever calling the RPC", async () => {
    await expect(markDraftPromoted("not-a-uuid", OTHER_VALID_ID)).rejects.toMatchObject({
      name: "EstimateValidationError",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("rejects a malformed estimate id BEFORE ever calling the RPC", async () => {
    await expect(markDraftPromoted(VALID_ID, "not-a-uuid")).rejects.toMatchObject({
      name: "EstimateValidationError",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("classifies a draft 'not found' RPC raise", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: `mark_estimate_draft_promoted: draft ${VALID_ID} not found` },
    });

    await expect(markDraftPromoted(VALID_ID, OTHER_VALID_ID)).rejects.toMatchObject({
      name: "EstimateValidationError",
      message: "Draft not found.",
    });
  });

  // Fix round 1 (adversarial review, 2026-09-08): mark_estimate_draft_promoted's
  // own raise texts diverge from upsert/discard's — VERBATIM migration
  // strings (supabase/migrations/20260903120000_estimate_redesign_schema.sql
  // lines ~569/~582), not paraphrases.

  it("classifies the VERBATIM 'estimate % not found' RPC raise as Estimate not found (distinct from Draft not found)", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: `mark_estimate_draft_promoted: estimate ${OTHER_VALID_ID} not found` },
    });

    await expect(markDraftPromoted(VALID_ID, OTHER_VALID_ID)).rejects.toMatchObject({
      name: "EstimateValidationError",
      message: "Estimate not found.",
    });
  });

  it("classifies the VERBATIM 'draft % is already promoted' RPC raise (not just 'is promoted')", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: `mark_estimate_draft_promoted: draft ${VALID_ID} is already promoted` },
    });

    await expect(markDraftPromoted(VALID_ID, OTHER_VALID_ID)).rejects.toMatchObject({
      name: "EstimateValidationError",
      message: "This draft has already become a saved estimate.",
    });
  });
});

// ============================================================
// classifyDraftRpcError — direct unit tests against every VERBATIM raise
// text in supabase/migrations/20260903120000_estimate_redesign_schema.sql
// (fix round 1, adversarial review, 2026-09-08). All 8 "% not
// found"/"is discarded"/"is promoted"/"is already promoted" raises across
// the three RPCs, plus the RPC-name-collision regression case
// (function names all contain the literal substring "estimate").
// ============================================================

describe("classifyDraftRpcError — VERBATIM migration raise texts", () => {
  const id = VALID_ID;
  const cases: Array<[string, string | null]> = [
    [`upsert_estimate_draft: draft ${id} not found`, "Draft not found."],
    [`upsert_estimate_draft: draft ${id} is discarded`, "This draft has been discarded."],
    [`upsert_estimate_draft: draft ${id} is promoted`, "This draft has already become a saved estimate."],
    [`discard_estimate_draft: draft ${id} not found`, "Draft not found."],
    [`discard_estimate_draft: draft ${id} is promoted`, "This draft has already become a saved estimate."],
    [`mark_estimate_draft_promoted: estimate ${id} not found`, "Estimate not found."],
    [`mark_estimate_draft_promoted: draft ${id} not found`, "Draft not found."],
    [`mark_estimate_draft_promoted: draft ${id} is discarded`, "This draft has been discarded."],
    [
      `mark_estimate_draft_promoted: draft ${id} is already promoted`,
      "This draft has already become a saved estimate.",
    ],
    // Regression case for the RPC-name-collision bug this fix round
    // caught: every RPC name here contains the literal substring
    // "estimate" (upsert_ESTIMATE_draft, mark_ESTIMATE_draft_promoted) —
    // a naive `.includes("estimate")` needle would misclassify every
    // plain "draft not found" as "Estimate not found.". Confirmed NOT
    // reproduced above (the two `draft % not found` cases correctly
    // return "Draft not found.").
    ["connection reset by peer", null],
  ];

  it.each(cases)("classifies %j as %j", (message, expected) => {
    expect(classifyDraftRpcError(message)).toBe(expected);
  });
});
