// ============================================================
// Lost Boys Demolition — web app — estimate_drafts repo (server-only)
//
// estimate redesign, Session 18, 2026-09-08, spec §3 "Drafts". Backs
// "Save as draft" on every step of the four-step wizard
// (docs/superpowers/plans/2026-09-02-estimate-builder-redesign.md,
// "Locked interfaces"). All writes go through the three service-role-only
// RPCs defined by
// supabase/migrations/20260903120000_estimate_redesign_schema.sql —
// upsert_estimate_draft, discard_estimate_draft, mark_estimate_draft_
// promoted — the same "app-layer trust boundary in front of a service-role
// client" posture as repo.ts (see that file's module doc comment). Reads
// (getDraft/listDrafts) go straight through `.from("estimate_drafts")`
// like repo.ts's own read paths, since estimate_drafts carries RLS with no
// policies and this module always runs behind createAdminClient()
// (service_role bypasses RLS) — no RPC needed for a plain select.
//
// Drafts are TEAM-SHARED (controller ruling, task-S1-brief.md /
// task-L3-brief.md): any picker name may update or discard any draft — the
// `actorName` parameter on every mutating function here is attribution
// only (feeds `estimate_drafts.created_by_name` on insert), never an
// ownership check. This mirrors the picker-name convention used
// throughout the no-login estimate tool (see repo.ts's actions.ts
// callers) — there is no auth.users row backing a picker name, so there
// is nothing to check ownership against even if the product wanted to.
//
// EstimateValidationError (imported from ./repo, not redefined here) is
// reused for every "this input/state is wrong, not a system failure"
// case — a malformed id, or an RPC raise classified as expected by
// `classifyDraftRpcError` below — so callers (actions.ts) can treat
// "friendly, expected" failures uniformly across repo.ts and this module.
// ============================================================

import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { isValidEstimateId } from "./ids";
import { EstimateValidationError } from "./repo";
import type { WizardState } from "./wizard";

/** Mirrors `estimate_drafts` columns exactly (supabase-js hands these back
 *  verbatim from a `select("*")` or an RPC that `returns
 *  public.estimate_drafts`) — same "Row" convention as EstimateRow/
 *  EstimateLineItemRow in ./types. `payload` is `unknown`, not
 *  `WizardState`, because a stored draft is only as trustworthy as
 *  whatever wrote it — callers MUST re-validate via wizard.ts's
 *  `parseWizardState` before treating it as a real WizardState (this is
 *  exactly what saveDraftAction/the resume page does). */
export interface EstimateDraftRow {
  id: string;
  created_by_name: string;
  job_name: string | null;
  current_step: number;
  payload: unknown;
  promoted_estimate_id: string | null;
  discarded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpsertDraftInput {
  /** null -> insert a new draft; a UUID -> update that existing draft. */
  id: string | null;
  payload: WizardState;
  step: 1 | 2 | 3 | 4;
}

/** Default number of drafts `listDrafts` returns to the caller (the
 *  drafts list's realistic display size).
 *
 * Final fix wave (Session 20, 2026-09-08, final-review.md Important #3,
 * ruling): `listDrafts` no longer has a separate cap-then-throw threshold
 * (the fix-round-1 `QUERY_ROW_CAP`/1000 convention `ledger/repo.ts`/
 * `jobs/healthRepo.ts` use — retained THERE, unchanged, for trusted read
 * data). `saveDraftAction` is reachable from the network-open, no-login
 * estimator surface (see CLAUDE.md "No-login estimate tool"): a script
 * posting ~1000 draft writes would make the throw-on-cap contract a
 * denial-of-service against every viewer of `/estimates`, since that
 * page `await`s `listDrafts()` on every render. `listDrafts` now DEGRADES
 * instead — it queries `limit + 1` rows and returns whichever of them fit
 * within `limit`, plus a `truncated` flag the one caller
 * (`estimates/page.tsx`) uses to render "Showing the newest N drafts"
 * rather than an error. */
const DEFAULT_LIST_LIMIT = 100;

// Fix round 1 (adversarial review, 2026-09-08): the three RPCs' raise
// texts are NOT uniform. upsert_estimate_draft/discard_estimate_draft both
// raise "draft % is promoted", but mark_estimate_draft_promoted raises
// "draft % is already promoted" — a plain `.includes("is promoted")`
// needle does not match "is already promoted" (the two words are not
// adjacent), so that raise fell through to the generic Error branch
// before this fix. mark_estimate_draft_promoted also raises TWO distinct
// "not found" texts — "estimate % not found" (p_estimate_id) and
// "draft % not found" (p_id) — that need DIFFERENT friendly messages, and
// a plain `.includes("estimate")` needle would false-positive on every
// RPC name here (upsert_estimate_draft/discard_estimate_draft/
// mark_estimate_draft_promoted all contain the literal substring
// "estimate" in their own names). The four patterns below use \b word
// boundaries specifically to route around that: an underscore is a \w
// character, so `\bestimate\b` does NOT match the "_estimate_" inside
// those function names, only a real standalone "estimate" token (as in
// "estimate <uuid> not found").
const ALREADY_PROMOTED_PATTERN = /\bis\s+(?:already\s+)?promoted\b/i;
const DISCARDED_PATTERN = /\bis\s+discarded\b/i;
const ESTIMATE_NOT_FOUND_PATTERN = /\bestimate\s+\S+\s+not found\b/i;
const DRAFT_NOT_FOUND_PATTERN = /\bdraft\s+\S+\s+not found\b/i;

/**
 * Maps a drafts-RPC raise text to a friendly message, the same
 * "cross-lane API matched by substring" pattern commercialLifecycle.ts's
 * classifyAcceptanceEventError uses for the acceptance-event RPC (regex
 * here rather than plain `.includes()`, per the four patterns' doc
 * comment above). Exported for direct unit testing against the VERBATIM
 * migration strings. Returns null for an unrecognized message — callers
 * fall back to a plain Error carrying the raw RPC message in that case,
 * same as repo.ts's generic RPC-error branches.
 */
export function classifyDraftRpcError(message: string): string | null {
  if (ALREADY_PROMOTED_PATTERN.test(message)) {
    return "This draft has already become a saved estimate.";
  }
  if (DISCARDED_PATTERN.test(message)) {
    return "This draft has been discarded.";
  }
  if (ESTIMATE_NOT_FOUND_PATTERN.test(message)) {
    return "Estimate not found.";
  }
  if (DRAFT_NOT_FOUND_PATTERN.test(message)) {
    return "Draft not found.";
  }
  return null;
}

function throwFromRpcError(rpcName: string, error: { message: string }): never {
  const friendly = classifyDraftRpcError(error.message);
  if (friendly) {
    throw new EstimateValidationError([friendly]);
  }
  throw new Error(`${rpcName} failed: ${error.message}`);
}

/** Cheap defense-in-depth shape check — same rationale as ids.ts's own
 *  doc comment: a malformed id should never reach a `.eq("id", id)` query
 *  or an RPC's `::uuid` cast, which would otherwise surface as an opaque
 *  Postgres error instead of a clear message. */
function assertValidId(id: string, label: string): void {
  if (!isValidEstimateId(id)) {
    throw new EstimateValidationError([`invalid ${label}`]);
  }
}

/** Insert (p_id null) or update (p_id set) a draft. See this module's
 *  header comment for the team-shared / no-ownership-check posture. */
export async function upsertDraft(
  input: UpsertDraftInput,
  actorName: string,
): Promise<EstimateDraftRow> {
  if (input.id !== null) {
    assertValidId(input.id, "draft id");
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("upsert_estimate_draft", {
    p_id: input.id,
    p_payload: input.payload,
    p_step: input.step,
    p_actor_name: actorName,
  });

  if (error) {
    throwFromRpcError("upsert_estimate_draft", error);
  }

  return data as EstimateDraftRow;
}

/**
 * Returns null when the draft is missing, discarded, OR promoted — the
 * resume page (and every other reader) treats all three as "gone",
 * per task-L3-brief.md. This is a plain select, not the RPC path: reads
 * don't need the RPC's actor-name guard or row locking.
 */
export async function getDraft(id: string): Promise<EstimateDraftRow | null> {
  assertValidId(id, "draft id");

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("estimate_drafts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`getDraft: query failed: ${error.message}`);
  }
  if (!data) {
    return null;
  }

  const row = data as EstimateDraftRow;
  if (row.discarded_at !== null || row.promoted_estimate_id !== null) {
    return null;
  }
  return row;
}

/**
 * Fix round 1 (adversarial review, C2, controller-authorized ONE additive
 * function): like `getDraft`, but does NOT collapse a promoted or
 * discarded row to `null` — it returns the row's actual state regardless.
 * `null` only for a missing row or a malformed id (mirrors `getDraft`'s
 * validation, but returns `null` instead of throwing — this function's
 * whole point is to hand its caller enough information to render three
 * DIFFERENT outcomes, and an invalid id is just one more variant of
 * "nothing to show", not a system failure worth a thrown error).
 *
 * Needed because `getDraft`'s "promoted/discarded reads as gone" contract
 * is exactly wrong for `drafts/[id]/page.tsx`: a successful save from that
 * page calls `markDraftPromoted` then `revalidatePath("/estimates")`,
 * which re-renders THIS SAME route out from under the wizard's own
 * success screen — with `getDraft`, that re-render would call `notFound()`
 * on a promoted draft and replace "Estimate saved" with a 404. Callers
 * that must distinguish promoted/discarded/missing (this page) use
 * `getDraftAny`; every other reader (list pages, anything that truly wants
 * "gone means gone") keeps using `getDraft`.
 */
export async function getDraftAny(id: string): Promise<EstimateDraftRow | null> {
  if (!isValidEstimateId(id)) {
    return null;
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("estimate_drafts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`getDraftAny: query failed: ${error.message}`);
  }

  return (data as EstimateDraftRow | null) ?? null;
}

/** `listDrafts`'s return shape (final fix wave, Session 20, 2026-09-08,
 *  final-review.md Important #3) — `rows` is always exactly `<= limit`
 *  entries (the newest by `updated_at`); `truncated` is true whenever
 *  MORE in-progress drafts exist than `rows` shows, so the one caller can
 *  render an honest "Showing the newest N drafts" note instead of the
 *  list silently looking complete. */
export interface ListDraftsResult {
  rows: EstimateDraftRow[];
  truncated: boolean;
}

/**
 * Lists in-progress drafts (not discarded, not promoted), newest
 * `updated_at` first — the drafts list's data source.
 *
 * DEGRADES, never throws, on volume (final fix wave, Session 20,
 * 2026-09-08, final-review.md Important #3, ruling — see
 * `DEFAULT_LIST_LIMIT`'s doc comment for why): queries `limit + 1` rows —
 * one more than it will ever display — so a `limit`-plus-one result tells
 * us more rows exist without needing a second `count` query. `rows` is
 * that result sliced back down to `limit`; `truncated` is whether the
 * `+1` row actually came back.
 */
export async function listDrafts(limit = DEFAULT_LIST_LIMIT): Promise<ListDraftsResult> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("estimate_drafts")
    .select("*")
    .is("discarded_at", null)
    .is("promoted_estimate_id", null)
    .order("updated_at", { ascending: false })
    .limit(limit + 1);

  if (error) {
    throw new Error(`listDrafts: query failed: ${error.message}`);
  }

  const rows = (data ?? []) as EstimateDraftRow[];
  return { rows: rows.slice(0, limit), truncated: rows.length > limit };
}

/** Soft-deletes a draft. discard_estimate_draft is idempotent on an
 *  already-discarded row (returns it unchanged rather than raising) — see
 *  the migration's doc comment — so this function is too. */
export async function discardDraft(id: string, actorName: string): Promise<EstimateDraftRow> {
  assertValidId(id, "draft id");

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("discard_estimate_draft", {
    p_id: id,
    p_actor_name: actorName,
  });

  if (error) {
    throwFromRpcError("discard_estimate_draft", error);
  }

  return data as EstimateDraftRow;
}

/**
 * Records which draft a newly-created (immutable) estimate came from.
 * Called by actions.ts's createEstimateAction/newVersionAction
 * immediately after a successful create_estimate_with_items_v2 call, on a
 * BEST-EFFORT basis — see actions.ts's doc comment for why a failure here
 * surfaces as a warning, not a failed create. No actor parameter: this is
 * system-side bookkeeping following a create the actor already performed,
 * not a new user-attributable action in its own right (matches the RPC's
 * own signature, which likewise takes no p_actor_name).
 */
export async function markDraftPromoted(
  id: string,
  estimateId: string,
): Promise<EstimateDraftRow> {
  assertValidId(id, "draft id");
  assertValidId(estimateId, "estimate id");

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("mark_estimate_draft_promoted", {
    p_id: id,
    p_estimate_id: estimateId,
  });

  if (error) {
    throwFromRpcError("mark_estimate_draft_promoted", error);
  }

  return data as EstimateDraftRow;
}
