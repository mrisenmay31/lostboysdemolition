import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// actions.test.ts — review finding I-2(b): the allowlist trust boundary
// (resolveActor inside actions.ts) has no rejection tests. These prove
// that a mutating server action refuses an invalid estimatorName BEFORE
// ever calling into the data layer — i.e. the repo functions below are
// never invoked for "dane" (wrong case), "" (empty), or "Bob" (not on the
// roster).
//
// The whole @/lib/estimates/repo module is mocked (same vi.hoisted +
// vi.mock pattern rates.test.ts uses for @/lib/supabase/admin), so the
// real repo.ts — and its `import "server-only"` — never loads under test.
// BUT actions.ts (Task 11b) also has a static top-level
// `import { pushEstimateToGhl } from "@/lib/ghl/push"`, and push.ts's own
// first line is `import "server-only"` — that one IS unmocked here (this
// file never touches pushEstimateAction), so importing "../actions" at
// all still pulls in the real server-only package. vitest runs in a
// plain Node environment (no "react-server" export condition), so the
// real package throws on import outside a Server Component — same
// condition client.test.ts/log.test.ts/rates.test.ts/estimateDoc.test.ts
// stub for. Match that precedent.
vi.mock("server-only", () => ({}));

const {
  createEstimateMock,
  createNewVersionMock,
  updateStatusMock,
  updateQuoteMock,
} = vi.hoisted(() => ({
  createEstimateMock: vi.fn(),
  createNewVersionMock: vi.fn(),
  updateStatusMock: vi.fn(),
  updateQuoteMock: vi.fn(),
}));

class FakeEstimateValidationError extends Error {
  errors: string[];
  constructor(errors: string[]) {
    super(errors.join("; "));
    this.name = "EstimateValidationError";
    this.errors = errors;
  }
}

vi.mock("@/lib/estimates/repo", () => ({
  EstimateValidationError: FakeEstimateValidationError,
  createEstimate: createEstimateMock,
  createNewVersion: createNewVersionMock,
  updateStatus: updateStatusMock,
  updateQuote: updateQuoteMock,
}));

// Fix round F6: the commercial-lifecycle actions (present/accept/reverse/
// link) and findContactMatchesAction (post-F4 gating) need their
// underlying modules mocked the same way repo.ts is above, so their
// allowlist-rejection tests can assert "never called" cleanly.
const {
  presentEstimateMock,
  recordEstimateAcceptanceMock,
  reverseEstimateAcceptanceMock,
  linkEstimateIdentityMock,
} = vi.hoisted(() => ({
  presentEstimateMock: vi.fn(),
  recordEstimateAcceptanceMock: vi.fn(),
  reverseEstimateAcceptanceMock: vi.fn(),
  linkEstimateIdentityMock: vi.fn(),
}));

class FakeEstimateIdentityConflictError extends Error {
  conflictingEstimateNumber: number | null;
  constructor(ghlOpportunityId: string, conflictingEstimateNumber: number | null) {
    super(`conflict: ${ghlOpportunityId}`);
    this.name = "EstimateIdentityConflictError";
    this.conflictingEstimateNumber = conflictingEstimateNumber;
  }
}

class FakeOpportunityPipelineMismatchError extends Error {
  constructor(opportunityId: string) {
    super(`mismatch: ${opportunityId}`);
    this.name = "OpportunityPipelineMismatchError";
  }
}

vi.mock("@/lib/estimates/commercialLifecycle", () => ({
  EstimateIdentityConflictError: FakeEstimateIdentityConflictError,
  OpportunityPipelineMismatchError: FakeOpportunityPipelineMismatchError,
  presentEstimate: presentEstimateMock,
  recordEstimateAcceptance: recordEstimateAcceptanceMock,
  reverseEstimateAcceptance: reverseEstimateAcceptanceMock,
  linkEstimateIdentity: linkEstimateIdentityMock,
}));

const { findContactMatchesMock } = vi.hoisted(() => ({
  findContactMatchesMock: vi.fn(),
}));
vi.mock("@/lib/ghl/prefill", () => ({
  findContactMatches: findContactMatchesMock,
}));

// estimate redesign, Session 18, 2026-09-08, spec §3 "Drafts" (Task L3):
// saveDraftAction/discardDraftAction and the draft-promotion leg of
// createEstimateAction/newVersionAction go through @/lib/estimates/drafts
// — mocked the same way @/lib/estimates/repo is above. wizard.ts's
// parseWizardState is NOT mocked (it's pure, no "server-only" — see
// wizard.ts's own module doc comment), so saveDraftAction's tests exercise
// the real validation.
const { upsertDraftMock, discardDraftMock, markDraftPromotedMock } = vi.hoisted(() => ({
  upsertDraftMock: vi.fn(),
  discardDraftMock: vi.fn(),
  markDraftPromotedMock: vi.fn(),
}));
vi.mock("@/lib/estimates/drafts", () => ({
  upsertDraft: upsertDraftMock,
  discardDraft: discardDraftMock,
  markDraftPromoted: markDraftPromotedMock,
}));

// Fix round 1 (adversarial review, 2026-09-08): hoisted (rather than an
// inline vi.fn()) so saveDraftAction/discardDraftAction's tests can assert
// revalidatePath was — or, on a gate-rejection path, was NOT — called.
const { revalidatePathMock } = vi.hoisted(() => ({ revalidatePathMock: vi.fn() }));
vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

async function importActions() {
  return import("../actions");
}

// Real (unmocked) import — wizard.ts is pure, so saveDraftAction's tests
// below exercise the real parseWizardState against a real WizardState.
const { initialWizardState } = await import("@/lib/estimates/wizard");

beforeEach(() => {
  vi.resetModules();
  createEstimateMock.mockReset();
  createNewVersionMock.mockReset();
  updateStatusMock.mockReset();
  updateQuoteMock.mockReset();
  presentEstimateMock.mockReset();
  recordEstimateAcceptanceMock.mockReset();
  reverseEstimateAcceptanceMock.mockReset();
  linkEstimateIdentityMock.mockReset();
  findContactMatchesMock.mockReset();
  upsertDraftMock.mockReset();
  discardDraftMock.mockReset();
  markDraftPromotedMock.mockReset();
  revalidatePathMock.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const INVALID_NAMES = ["dane", "", "Bob"];

describe("createEstimateAction — allowlist rejection (review finding I-2b)", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j with a friendly error, without calling the repo", async (name) => {
    const { createEstimateAction } = await importActions();

    const result = await createEstimateAction({ some: "draft" }, name);

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(createEstimateMock).not.toHaveBeenCalled();
  });

  it("does call the repo for a valid estimator (control case, proves the mock wiring works)", async () => {
    createEstimateMock.mockResolvedValue({ id: "est-1" });
    const { createEstimateAction } = await importActions();

    const result = await createEstimateAction({ some: "draft" }, "Dane");

    expect(result.ok).toBe(true);
    expect(createEstimateMock).toHaveBeenCalledTimes(1);
    expect(createEstimateMock).toHaveBeenCalledWith({ some: "draft" }, { id: null, name: "Dane" });
  });
});

describe("newVersionAction — allowlist rejection (review finding I-2b)", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling the repo", async (name) => {
    const { newVersionAction } = await importActions();

    const result = await newVersionAction("parent-1", { some: "draft" }, name);

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(createNewVersionMock).not.toHaveBeenCalled();
  });
});

describe("updateStatusAction — allowlist rejection (review finding I-2b)", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling the repo", async (name) => {
    const { updateStatusAction } = await importActions();

    const result = await updateStatusAction("est-1", "sent", name);

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(updateStatusMock).not.toHaveBeenCalled();
  });
});

describe("updateQuoteAction — allowlist rejection (review finding I-2b)", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling the repo", async (name) => {
    const { updateQuoteAction } = await importActions();

    const result = await updateQuoteAction("est-1", 1000, "reason", name);

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(updateQuoteMock).not.toHaveBeenCalled();
  });
});

// ============================================================
// Fix round F6: extend the allowlist-rejection table to the five actions
// F1-F4's fix round touched/added — presentEstimateAction,
// recordEstimateAcceptanceAction, reverseEstimateAcceptanceAction, and
// linkEstimateIdentityAction had no rejection coverage at all before this
// round; findContactMatchesAction had NO gate whatsoever until F4. Same
// "rejects before ever calling the underlying function" shape as every
// describe block above.
// ============================================================

const VALID_UUID = "11111111-1111-1111-1111-111111111111";

describe("presentEstimateAction — allowlist rejection (fix round F6)", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling presentEstimate", async (name) => {
    const { presentEstimateAction } = await importActions();

    const result = await presentEstimateAction(VALID_UUID, name);

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(presentEstimateMock).not.toHaveBeenCalled();
  });
});

describe("recordEstimateAcceptanceAction — allowlist rejection (fix round F6)", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling recordEstimateAcceptance", async (name) => {
    const { recordEstimateAcceptanceAction } = await importActions();

    const result = await recordEstimateAcceptanceAction(
      {
        estimateId: VALID_UUID,
        method: "signature",
        customerContactName: "Jorge Ramirez",
        effectiveAt: "2026-08-19T00:00:00Z",
        note: "signed on-site",
        evidencePaths: [],
      },
      name,
    );

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(recordEstimateAcceptanceMock).not.toHaveBeenCalled();
  });
});

describe("reverseEstimateAcceptanceAction — allowlist rejection (fix round F6)", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling reverseEstimateAcceptance", async (name) => {
    const { reverseEstimateAcceptanceAction } = await importActions();

    const result = await reverseEstimateAcceptanceAction(VALID_UUID, "quote_sent", "customer changed mind", name);

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(reverseEstimateAcceptanceMock).not.toHaveBeenCalled();
  });
});

describe("linkEstimateIdentityAction — allowlist rejection (fix round F6)", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling linkEstimateIdentity", async (name) => {
    const { linkEstimateIdentityAction } = await importActions();

    const result = await linkEstimateIdentityAction(
      {
        estimateId: VALID_UUID,
        selection: { ghlContactId: "contact-1", ghlOpportunityId: null, createContact: false, createOpportunity: true },
      },
      name,
    );

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(linkEstimateIdentityMock).not.toHaveBeenCalled();
  });
});

describe("findContactMatchesAction — allowlist rejection (fix round F4/F6)", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling findContactMatches", async (name) => {
    const { findContactMatchesAction } = await importActions();

    const result = await findContactMatchesAction("jorge@example.com", "555-0100", name);

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(findContactMatchesMock).not.toHaveBeenCalled();
  });

  it("does call findContactMatches for a valid estimator (control case)", async () => {
    findContactMatchesMock.mockResolvedValue([]);
    const { findContactMatchesAction } = await importActions();

    const result = await findContactMatchesAction("jorge@example.com", "555-0100", "Dane");

    expect(result).toEqual({ ok: true, contacts: [] });
    expect(findContactMatchesMock).toHaveBeenCalledTimes(1);
  });
});

// ============================================================
// estimate redesign, Session 18, 2026-09-08, spec §3 "Drafts" (Task L3):
// saveDraftAction, discardDraftAction, and the draft-promotion leg of
// createEstimateAction/newVersionAction.
// ============================================================

const DRAFT_PAYLOAD = initialWizardState({ estimateDate: "2026-09-08", markupPct: 25 });

function fakeDraftRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "draft-1",
    created_by_name: "Dane",
    job_name: null,
    current_step: 1,
    payload: DRAFT_PAYLOAD,
    promoted_estimate_id: null,
    discarded_at: null,
    created_at: "2026-09-08T00:00:00Z",
    updated_at: "2026-09-08T00:00:00Z",
    ...overrides,
  };
}

describe("saveDraftAction", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling upsertDraft", async (name) => {
    const { saveDraftAction } = await importActions();

    const result = await saveDraftAction({ id: null, payload: DRAFT_PAYLOAD, step: 1 }, name);

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(upsertDraftMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  // Fix round 1 (adversarial review, 2026-09-08): a server action's
  // declared parameter type is not enforced at runtime — `null` must
  // yield {ok:false}, never an unhandled rejection from destructuring
  // `input.payload`/`input.step` on a null value.
  it("rejects a null input WITHOUT throwing, without calling upsertDraft", async () => {
    const { saveDraftAction } = await importActions();

    // @ts-expect-error — exercising the runtime guard against a value the
    // declared type disallows but a real wire payload could still send.
    const result = await saveDraftAction(null, "Dane");

    expect(result).toEqual({ ok: false, error: "Draft is not valid." });
    expect(upsertDraftMock).not.toHaveBeenCalled();
  });

  it("rejects a payload parseWizardState can't parse, without calling upsertDraft", async () => {
    const { saveDraftAction } = await importActions();

    const result = await saveDraftAction({ id: null, payload: { not: "a wizard state" }, step: 1 }, "Dane");

    expect(result).toEqual({ ok: false, error: "Draft is not valid." });
    expect(upsertDraftMock).not.toHaveBeenCalled();
  });

  it("rejects a step outside 1-4 with a fixed message (not echoing the input), without calling upsertDraft", async () => {
    const { saveDraftAction } = await importActions();

    const result = await saveDraftAction({ id: null, payload: DRAFT_PAYLOAD, step: 5 }, "Dane");

    expect(result).toEqual({ ok: false, error: "Draft step must be 1–4." });
    expect(upsertDraftMock).not.toHaveBeenCalled();
  });

  it("rejects a non-integer step with the same fixed message, without calling upsertDraft", async () => {
    const { saveDraftAction } = await importActions();

    const result = await saveDraftAction({ id: null, payload: DRAFT_PAYLOAD, step: 1.5 }, "Dane");

    expect(result).toEqual({ ok: false, error: "Draft step must be 1–4." });
    expect(upsertDraftMock).not.toHaveBeenCalled();
  });

  it("happy path: calls upsertDraft with the parsed state, returns the trimmed draft shape, and revalidates /estimates", async () => {
    upsertDraftMock.mockResolvedValue(fakeDraftRow({ id: "draft-1", current_step: 2, updated_at: "2026-09-08T00:01:00Z" }));
    const { saveDraftAction } = await importActions();

    const result = await saveDraftAction({ id: "draft-1", payload: DRAFT_PAYLOAD, step: 2 }, "Dane");

    expect(result).toEqual({
      ok: true,
      draft: { id: "draft-1", updated_at: "2026-09-08T00:01:00Z", current_step: 2 },
    });
    expect(upsertDraftMock).toHaveBeenCalledWith(
      { id: "draft-1", payload: DRAFT_PAYLOAD, step: 2 },
      "Dane",
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/estimates");
  });

  it("surfaces a thrown error from upsertDraft as a friendly message", async () => {
    upsertDraftMock.mockRejectedValue(new Error("upsert_estimate_draft failed: boom"));
    const { saveDraftAction } = await importActions();

    const result = await saveDraftAction({ id: null, payload: DRAFT_PAYLOAD, step: 1 }, "Dane");

    expect(result).toEqual({ ok: false, error: "upsert_estimate_draft failed: boom" });
  });
});

describe("discardDraftAction", () => {
  it.each(INVALID_NAMES)("rejects estimatorName=%j without calling discardDraft", async (name) => {
    const { discardDraftAction } = await importActions();

    const result = await discardDraftAction(VALID_UUID, name);

    expect(result).toEqual({ ok: false, error: "Pick who's estimating first." });
    expect(discardDraftMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it("rejects a malformed id without calling discardDraft", async () => {
    const { discardDraftAction } = await importActions();

    const result = await discardDraftAction("not-a-uuid", "Dane");

    expect(result).toEqual({ ok: false, error: "invalid draft id" });
    expect(discardDraftMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it("happy path: calls discardDraft, returns ok, and revalidates /estimates", async () => {
    discardDraftMock.mockResolvedValue(fakeDraftRow({ discarded_at: "2026-09-08T01:00:00Z" }));
    const { discardDraftAction } = await importActions();

    const result = await discardDraftAction(VALID_UUID, "Dane");

    expect(result).toEqual({ ok: true });
    expect(discardDraftMock).toHaveBeenCalledWith(VALID_UUID, "Dane");
    expect(revalidatePathMock).toHaveBeenCalledWith("/estimates");
  });

  it("surfaces a thrown error from discardDraft as a friendly message", async () => {
    discardDraftMock.mockRejectedValue(new Error("discard_estimate_draft failed: boom"));
    const { discardDraftAction } = await importActions();

    const result = await discardDraftAction(VALID_UUID, "Dane");

    expect(result).toEqual({ ok: false, error: "discard_estimate_draft failed: boom" });
  });
});

describe("createEstimateAction / newVersionAction — draft promotion marking (Task L3)", () => {
  it("createEstimateAction calls markDraftPromoted with the draft id and the new estimate's id", async () => {
    createEstimateMock.mockResolvedValue({ id: "est-1" });
    markDraftPromotedMock.mockResolvedValue(fakeDraftRow({ promoted_estimate_id: "est-1" }));
    const { createEstimateAction } = await importActions();

    const result = await createEstimateAction({ some: "draft" }, "Dane", undefined, VALID_UUID);

    expect(result).toEqual({ ok: true, estimate: { id: "est-1" } });
    expect(markDraftPromotedMock).toHaveBeenCalledWith(VALID_UUID, "est-1");
  });

  it("createEstimateAction: a failed markDraftPromoted yields a draftWarning, not a failed result", async () => {
    createEstimateMock.mockResolvedValue({ id: "est-1" });
    markDraftPromotedMock.mockRejectedValue(new Error("mark_estimate_draft_promoted failed: boom"));
    const { createEstimateAction } = await importActions();

    const result = await createEstimateAction({ some: "draft" }, "Dane", undefined, VALID_UUID);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.estimate).toEqual({ id: "est-1" });
      expect(result.draftWarning).toContain("boom");
    }
  });

  it("createEstimateAction: no draftId means markDraftPromoted is never called", async () => {
    createEstimateMock.mockResolvedValue({ id: "est-1" });
    const { createEstimateAction } = await importActions();

    const result = await createEstimateAction({ some: "draft" }, "Dane");

    expect(result).toEqual({ ok: true, estimate: { id: "est-1" } });
    expect(markDraftPromotedMock).not.toHaveBeenCalled();
  });

  it("newVersionAction calls markDraftPromoted with the draft id and the new estimate's id", async () => {
    createNewVersionMock.mockResolvedValue({ id: "est-2" });
    markDraftPromotedMock.mockResolvedValue(fakeDraftRow({ promoted_estimate_id: "est-2" }));
    const { newVersionAction } = await importActions();

    const result = await newVersionAction("parent-1", { some: "draft" }, "Dane", VALID_UUID);

    expect(result).toEqual({ ok: true, estimate: { id: "est-2" } });
    expect(markDraftPromotedMock).toHaveBeenCalledWith(VALID_UUID, "est-2");
  });

  it("newVersionAction: a failed markDraftPromoted yields a draftWarning, not a failed result", async () => {
    createNewVersionMock.mockResolvedValue({ id: "est-2" });
    markDraftPromotedMock.mockRejectedValue(new Error("boom"));
    const { newVersionAction } = await importActions();

    const result = await newVersionAction("parent-1", { some: "draft" }, "Dane", VALID_UUID);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.draftWarning).toBeDefined();
    }
  });

  it("newVersionAction: no draftId means markDraftPromoted is never called", async () => {
    createNewVersionMock.mockResolvedValue({ id: "est-2" });
    const { newVersionAction } = await importActions();

    const result = await newVersionAction("parent-1", { some: "draft" }, "Dane");

    expect(result).toEqual({ ok: true, estimate: { id: "est-2" } });
    expect(markDraftPromotedMock).not.toHaveBeenCalled();
  });
});
