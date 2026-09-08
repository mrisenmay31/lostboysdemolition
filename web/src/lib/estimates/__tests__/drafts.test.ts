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

import { discardDraft, getDraft, listDrafts, markDraftPromoted, upsertDraft } from "../drafts";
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

describe("listDrafts", () => {
  it("filters to not-discarded/not-promoted, newest updated_at first, default limit 100", async () => {
    const builder = listChain({ data: [draftRow()], error: null });
    fromMock.mockReturnValue(builder);

    const result = await listDrafts();

    expect(result).toEqual([draftRow()]);
    expect(builder.is).toHaveBeenCalledWith("discarded_at", null);
    expect(builder.is).toHaveBeenCalledWith("promoted_estimate_id", null);
    expect(builder.order).toHaveBeenCalledWith("updated_at", { ascending: false });
    expect(builder.limit).toHaveBeenCalledWith(100);
  });

  it("throws the truncation sentinel (don't degrade) when the row count hits the limit exactly", async () => {
    const rows = [draftRow({ id: VALID_ID }), draftRow({ id: OTHER_VALID_ID })];
    fromMock.mockReturnValue(listChain({ data: rows, error: null }));

    await expect(listDrafts(2)).rejects.toThrow(/hit the 2-row limit/);
  });

  it("does not throw when the row count is under the limit", async () => {
    fromMock.mockReturnValue(listChain({ data: [draftRow()], error: null }));

    await expect(listDrafts(5)).resolves.toHaveLength(1);
  });

  it("throws a plain Error when the query itself fails", async () => {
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

  it("classifies a 'not found' RPC raise", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: `mark_estimate_draft_promoted: draft ${VALID_ID} not found` },
    });

    await expect(markDraftPromoted(VALID_ID, OTHER_VALID_ID)).rejects.toMatchObject({
      name: "EstimateValidationError",
      message: "Draft not found.",
    });
  });
});
