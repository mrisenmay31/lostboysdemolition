// ============================================================
// Lost Boys Demolition — web app — estimate builder redesign, Session 18,
// 2026-09-08, spec §3 Step 1 "Job scope". PURE — the Job step's scope
// picker logic (job-type filtering, search-over-names, the "+ Add as a
// custom line" chip decision, and reconciling a chip toggle into
// `WizardState.scopeLines`), extracted so it's unit-testable without
// jsdom (this repo's vitest runs in the `node` environment).
//
// Job-type filtering matches the OLD builder's `filteredScopeItems` memo
// (`_components/EstimateBuilder.tsx`) exactly: no job type picked yet ->
// show every active scope item; a job type picked -> only items whose
// `jobTypeApplicability` includes it.
// ============================================================

import type { LineItemDraft } from "@/lib/estimates/types";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import type { JobType } from "@/lib/estimates/types";
import { CURRENCY_IN_TEXT_PATTERN } from "@/lib/estimates/validate";

/** Sentinel value for the ChipGroup's dashed "+ Add … as a custom line"
 *  option — never a real scope_library id (those are UUIDs), so it can
 *  never collide with a real chip's `value`. */
export const ADD_CUSTOM_CHIP_VALUE = "__add_custom_scope_line__";

/** True when the raw query text contains a currency amount — final fix
 *  wave, Session 20, 2026-09-08, final-review.md Minor #4: ScopePicker
 *  uses this to disable the "+ Add as custom" chip and show a hint
 *  BEFORE Save, rather than only failing at Step 4 (validate.ts's
 *  identical rule was previously the ONLY place this was enforced, so a
 *  draft could carry "$500" in a custom line name through every
 *  intermediate save). Reuses validate.ts's own `CURRENCY_IN_TEXT_PATTERN`
 *  — never a second, possibly-drifted regex; validate.ts remains the
 *  actual enforcement point (this is a UX improvement, not a second one). */
export function queryHasCurrency(query: string): boolean {
  return CURRENCY_IN_TEXT_PATTERN.test(query);
}

export function filterScopeItemsByJobType(
  items: readonly ScopeLibraryItem[],
  jobType: JobType | null,
): ScopeLibraryItem[] {
  if (!jobType) return [...items];
  return items.filter((item) => item.jobTypeApplicability.includes(jobType));
}

/** Case-insensitive substring match on name — same rule the mockup's
 *  `LIB.filter(n => !q || n.toLowerCase().includes(q))` demo JS uses. */
export function filterLibraryByQuery(
  items: readonly ScopeLibraryItem[],
  query: string,
): ScopeLibraryItem[] {
  const trimmed = query.trim().toLowerCase();
  if (trimmed === "") return [...items];
  return items.filter((item) => item.name.toLowerCase().includes(trimmed));
}

/** True when the (trimmed, case-folded) query exactly matches one of the
 *  given items' names — the gate for whether the "+ Add as custom" chip
 *  should appear at all. A blank query never offers it (nothing to add). */
export function queryMatchesExistingNameExactly(
  items: readonly ScopeLibraryItem[],
  query: string,
): boolean {
  const trimmed = query.trim().toLowerCase();
  if (trimmed === "") return true; // blank query: never show the add-custom chip
  return items.some((item) => item.name.toLowerCase() === trimmed);
}

/**
 * Reconciles a ChipGroup multi-select's new set of picked library ids
 * against the current `scopeLines`: keeps every existing CUSTOM line
 * untouched (they aren't represented by a library chip at all), keeps
 * every existing library line whose id is still in `nextIds`, and appends
 * a fresh line for any id in `nextIds` that wasn't already present.
 * Does not mutate its input.
 */
export function reconcileScopeLines(
  currentLines: readonly LineItemDraft[],
  libraryItems: readonly ScopeLibraryItem[],
  nextIds: readonly string[],
): LineItemDraft[] {
  const customLines = currentLines.filter((line) => line.isCustom);
  const keptLibraryLines = currentLines.filter(
    (line) => !line.isCustom && line.scopeLibraryId && nextIds.includes(line.scopeLibraryId),
  );
  const keptIds = new Set(keptLibraryLines.map((line) => line.scopeLibraryId));
  const addedLines: LineItemDraft[] = nextIds
    .filter((id) => !keptIds.has(id))
    .map((id) => libraryItems.find((item) => item.id === id))
    .filter((item): item is ScopeLibraryItem => item !== undefined)
    .map((item) => ({
      scopeLibraryId: item.id,
      name: item.name,
      description: item.defaultDescription,
      customerPrice: 0,
      isCustom: false,
    }));
  return [...keptLibraryLines, ...addedLines, ...customLines];
}

/** Appends a custom line for the (trimmed) query text — a no-op when the
 *  query is blank. Does not de-duplicate against an existing custom line
 *  with the same text: the estimator typed it deliberately, twice is
 *  their call, and `validate.ts`'s currency-in-text rule (not this
 *  function's job) is the only thing that can reject scope text. */
export function addCustomScopeLine(
  currentLines: readonly LineItemDraft[],
  rawQuery: string,
): LineItemDraft[] {
  const name = rawQuery.trim();
  if (name === "") return [...currentLines];
  const newLine: LineItemDraft = {
    scopeLibraryId: null,
    name,
    customerPrice: 0,
    isCustom: true,
  };
  return [...currentLines, newLine];
}

export function removeScopeLineAt(
  currentLines: readonly LineItemDraft[],
  index: number,
): LineItemDraft[] {
  return currentLines.filter((_, i) => i !== index);
}
