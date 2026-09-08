"use client";

import { useState } from "react";
import { ChipGroup, Field, Input, type ChipOption } from "@/components/ui";
import type { LineItemDraft } from "@/lib/estimates/types";
import type { ScopeLibraryItem } from "@/lib/estimates/builderLogic";
import {
  ADD_CUSTOM_CHIP_VALUE,
  addCustomScopeLine,
  filterLibraryByQuery,
  queryHasCurrency,
  queryMatchesExistingNameExactly,
  reconcileScopeLines,
  removeScopeLineAt,
} from "../_lib/scopeFilter";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18,
 * 2026-09-08, spec §3 Step 1 "Job scope" / mockup `.lib`/`.picked`. A
 * search field over the (already job-type-filtered — see JobStep)
 * `scopeItems`, rendered as toggle chips, plus a dashed "+ Add as custom"
 * chip when the typed text matches no existing name, and the picked list
 * below with a remove control. All the actual set-reconciliation logic
 * lives in `_lib/scopeFilter.ts` (pure, tested) — this component is only
 * wiring: local search-box state (ephemeral UI state, not part of
 * `WizardState`) plus the ChipGroup/picked-list markup.
 */
export interface ScopePickerProps {
  scopeItems: readonly ScopeLibraryItem[];
  scopeLines: readonly LineItemDraft[];
  onChange: (lines: LineItemDraft[]) => void;
}

export function ScopePicker({ scopeItems, scopeLines, onChange }: ScopePickerProps) {
  const [query, setQuery] = useState("");

  const filteredItems = filterLibraryByQuery(scopeItems, query);
  const pickedLibraryIds = scopeLines
    .filter((line) => !line.isCustom && line.scopeLibraryId)
    .map((line) => line.scopeLibraryId as string);

  // Final fix wave (Session 20, 2026-09-08, final-review.md Minor #4): the
  // "+ Add as custom" chip is disabled (not hidden — the estimator should
  // still see it and understand WHY nothing happens) whenever the typed
  // text contains a currency amount, matching validate.ts's own
  // CURRENCY_IN_TEXT_PATTERN so the estimator hears the rule at Step 1
  // rather than only at Step 4 Save.
  const queryIsCurrency = queryHasCurrency(query);

  const options: ChipOption<string>[] = filteredItems.map((item) => ({
    value: item.id,
    label: item.name,
  }));
  if (!queryMatchesExistingNameExactly(scopeItems, query)) {
    options.push({
      value: ADD_CUSTOM_CHIP_VALUE,
      label: `+ Add "${query.trim()}" as a custom line`,
      dashed: true,
      disabled: queryIsCurrency,
    });
  }

  function handleChipChange(next: string | string[]) {
    if (Array.isArray(next)) {
      onChange(reconcileScopeLines(scopeLines, scopeItems, next));
      return;
    }
    // Defense in depth: the chip's native `disabled` attribute already
    // blocks this click when `queryIsCurrency` — this guard is a no-op in
    // the normal browser path, matching this codebase's other
    // belt-and-suspenders UI guards (e.g. the /jobs layout gate).
    if (next === ADD_CUSTOM_CHIP_VALUE && !queryIsCurrency) {
      onChange(addCustomScopeLine(scopeLines, query));
      setQuery("");
    }
  }

  function handleRemove(index: number) {
    onChange(removeScopeLineAt(scopeLines, index));
  }

  return (
    <div className="grid gap-3">
      <Field
        label="Job scope"
        htmlFor="scope-search"
        error={queryIsCurrency ? "Line names can't contain a dollar amount" : undefined}
      >
        <Input
          id="scope-search"
          type="text"
          placeholder="Search scope or type a custom line"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </Field>
      <ChipGroup
        multi
        ariaLabel="Scope library"
        options={options}
        values={pickedLibraryIds}
        onChange={handleChipChange}
      />
      <div className="grid gap-1.5">
        {scopeLines.length === 0 ? (
          <p className="m-0 text-xs text-muted">
            No scope picked yet. The estimate will show one line, &quot;Demolition services&quot;.
          </p>
        ) : (
          scopeLines.map((line, index) => (
            <div
              key={`${line.scopeLibraryId ?? "custom"}-${line.name}-${index}`}
              className="flex items-center gap-2.5 rounded-[11px] border border-line bg-canvas-warm px-3 py-2.5"
            >
              <span className="flex-1 text-sm font-semibold">
                {line.name}
                {line.isCustom ? (
                  <span className="ml-1.5 rounded-[6px] bg-accent-soft px-1.5 py-px text-[10px] font-extrabold uppercase text-accent">
                    custom
                  </span>
                ) : null}
              </span>
              <button
                type="button"
                aria-label={`Remove ${line.name}`}
                onClick={() => handleRemove(index)}
                className="border-0 bg-transparent px-1 text-lg leading-none text-muted"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ScopePicker;
