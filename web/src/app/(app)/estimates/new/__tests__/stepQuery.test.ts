import { describe, expect, it } from "vitest";
import {
  canSaveDraft,
  chooseUrlWriter,
  clampStep,
  mergeStepQuery,
  parseStepParam,
  resolveInitialStep,
} from "../_lib/stepQuery";

describe("parseStepParam", () => {
  it("parses valid steps", () => {
    expect(parseStepParam("1")).toBe(1);
    expect(parseStepParam("2")).toBe(2);
    expect(parseStepParam("3")).toBe(3);
    expect(parseStepParam("4")).toBe(4);
  });
  it("returns null for null/undefined", () => {
    expect(parseStepParam(null)).toBeNull();
    expect(parseStepParam(undefined)).toBeNull();
  });
  it("returns null for out-of-range or unparseable values", () => {
    expect(parseStepParam("0")).toBeNull();
    expect(parseStepParam("5")).toBeNull();
    expect(parseStepParam("abc")).toBeNull();
    expect(parseStepParam("")).toBeNull();
  });
});

// Fix round 1 (adversarial review, C1): mergeStepQuery replaces
// buildStepQuery — it must PRESERVE every other param on the URL,
// most importantly `?ghlOpportunityId=`.
describe("mergeStepQuery", () => {
  it("sets step on an empty search string", () => {
    expect(mergeStepQuery("", 1)).toBe("?step=1");
  });

  it("preserves an existing unrelated param (the C1 regression case)", () => {
    expect(mergeStepQuery("ghlOpportunityId=opp-1", 2)).toBe("?ghlOpportunityId=opp-1&step=2");
  });

  it("preserves MULTIPLE existing params", () => {
    const result = mergeStepQuery("ghlOpportunityId=opp-1&foo=bar", 3);
    const params = new URLSearchParams(result.slice(1));
    expect(params.get("ghlOpportunityId")).toBe("opp-1");
    expect(params.get("foo")).toBe("bar");
    expect(params.get("step")).toBe("3");
  });

  it("overwrites an existing step value rather than duplicating it", () => {
    expect(mergeStepQuery("step=1", 4)).toBe("?step=4");
  });

  it("drops any existing draft param (I1: /estimates/new never carries ?draft=)", () => {
    expect(mergeStepQuery("step=2&draft=abc-123", 3)).toBe("?step=3");
  });

  // Final fix wave (Session 20, 2026-09-08, final-review.md Minor #9):
  // opts.stripGhlIdentity — deleted only when explicitly opted in, never
  // by default, so the C1 regression above (ghlOpportunityId surviving
  // ordinary step changes) cannot come back for a genuine GHL-first flow.
  describe("opts.stripGhlIdentity", () => {
    it("leaves ghlOpportunityId/ghlContactId alone by default (no opts arg)", () => {
      const result = mergeStepQuery("ghlOpportunityId=opp-1&ghlContactId=con-1", 2);
      expect(result).toBe("?ghlOpportunityId=opp-1&ghlContactId=con-1&step=2");
    });

    it("leaves them alone when stripGhlIdentity is explicitly false", () => {
      const result = mergeStepQuery("ghlOpportunityId=opp-1", 2, { stripGhlIdentity: false });
      expect(result).toBe("?ghlOpportunityId=opp-1&step=2");
    });

    it("strips BOTH ghlOpportunityId and ghlContactId when stripGhlIdentity is true", () => {
      const result = mergeStepQuery("ghlOpportunityId=opp-1&ghlContactId=con-1&foo=bar", 1, {
        stripGhlIdentity: true,
      });
      const params = new URLSearchParams(result.slice(1));
      expect(params.get("ghlOpportunityId")).toBeNull();
      expect(params.get("ghlContactId")).toBeNull();
      expect(params.get("foo")).toBe("bar");
      expect(params.get("step")).toBe("1");
    });

    it("is a no-op when those params were never present", () => {
      expect(mergeStepQuery("foo=bar", 3, { stripGhlIdentity: true })).toBe("?foo=bar&step=3");
    });
  });
});

// W fix 0 (controller ruling, 2026-09-08 — spec §3 Drafts: "opening one
// resumes at the saved step on any device"): exact cases the ruling named.
describe("resolveInitialStep", () => {
  it("no param + saved 3 -> 3", () => {
    expect(resolveInitialStep(null, 3)).toBe(3);
  });
  it("param 2 + saved 3 -> 2 (a valid URL step always wins)", () => {
    expect(resolveInitialStep("2", 3)).toBe(2);
  });
  it("garbage param + saved 4 -> 4", () => {
    expect(resolveInitialStep("abc", 4)).toBe(4);
  });
  it("nothing -> 1", () => {
    expect(resolveInitialStep(null, undefined)).toBe(1);
    expect(resolveInitialStep(undefined, undefined)).toBe(1);
  });
});

describe("clampStep", () => {
  it("passes through valid steps unchanged", () => {
    expect(clampStep(1)).toBe(1);
    expect(clampStep(4)).toBe(4);
  });
  it("clamps out-of-range values to the nearest bound", () => {
    expect(clampStep(0)).toBe(1);
    expect(clampStep(-5)).toBe(1);
    expect(clampStep(5)).toBe(4);
    expect(clampStep(99)).toBe(4);
  });
  it("rounds a fractional value before clamping", () => {
    expect(clampStep(2.6)).toBe(3);
  });
  it("falls back to 1 for a non-finite value", () => {
    expect(clampStep(NaN)).toBe(1);
    expect(clampStep(Infinity)).toBe(1);
  });
});

// W fix round 2 (item 1): drafts are a create-mode-only concept — a draft
// saved while revising has no `mode`/`parentId` to resume with.
describe("canSaveDraft", () => {
  it("allows drafts in create mode", () => {
    expect(canSaveDraft("create")).toBe(true);
  });
  it("disallows drafts in revise mode", () => {
    expect(canSaveDraft("revise")).toBe(false);
  });
});

// W fix round 4 (task-W-review-3.md Breakage #1): the URL-writer decision,
// extracted out of `EstimateWizard.tsx`'s sync effect so the branch that
// decides between the draft-route flip and ordinary `?step=` bookkeeping is
// covered without jsdom. The effect calls this helper, so these cases are
// the real decision, not a restatement of it.
describe("chooseUrlWriter", () => {
  it("navigates while the draft-route flip is owed — including mid-flight", () => {
    // The flip's own in-flight window: `usePathname()` still reads
    // `/estimates/new` because the (force-dynamic) drafts route hasn't
    // committed, and a step tap re-runs the effect. It must re-fire
    // `router.replace` (last-wins), never `history.replaceState`, which
    // would dispatch ACTION_RESTORE and cancel the pending flip.
    expect(chooseUrlWriter({ mode: "create", draftId: "d1", pathname: "/estimates/new" })).toBe(
      "navigate",
    );
  });

  it("syncs once the wizard is on the drafts route", () => {
    expect(
      chooseUrlWriter({ mode: "create", draftId: "d1", pathname: "/estimates/drafts/d1" }),
    ).toBe("sync");
  });

  it("syncs in revise mode", () => {
    expect(
      chooseUrlWriter({ mode: "revise", draftId: null, pathname: "/estimates/abc/revise" }),
    ).toBe("sync");
    // Defense in depth: even if a draft id somehow reached a revise-mode
    // wizard, drafts are create-only (`canSaveDraft`) — never flip.
    expect(
      chooseUrlWriter({ mode: "revise", draftId: "d1", pathname: "/estimates/abc/revise" }),
    ).toBe("sync");
  });

  it("syncs on /estimates/new before any draft exists", () => {
    expect(chooseUrlWriter({ mode: "create", draftId: null, pathname: "/estimates/new" })).toBe(
      "sync",
    );
    expect(chooseUrlWriter({ mode: "create", draftId: "", pathname: "/estimates/new" })).toBe(
      "sync",
    );
  });
});
