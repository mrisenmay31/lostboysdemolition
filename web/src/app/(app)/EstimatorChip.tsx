"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  ESTIMATOR_STORAGE_KEY,
  ESTIMATORS,
  isEstimatorName,
  type EstimatorName,
} from "@/lib/estimator";

/** Cross-component subscription so the header chip and the builder stay in
 *  sync when the pick changes (storage events also cover other tabs). */
const listeners = new Set<() => void>();
function emit() { for (const l of listeners) l(); }
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
}
function getSnapshot(): EstimatorName | null {
  const v = localStorage.getItem(ESTIMATOR_STORAGE_KEY);
  return isEstimatorName(v) ? v : null;
}

export function useEstimator() {
  const estimator = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const setEstimator = useCallback((name: EstimatorName) => {
    localStorage.setItem(ESTIMATOR_STORAGE_KEY, name);
    emit();
  }, []);
  return { estimator, setEstimator };
}

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D1). Restyled onto the mockup's `.who` chip treatment — 28px
 * pill buttons, `--line` border, pressed = ink background / surface text —
 * using tokens instead of zinc utility classes. `useEstimator`'s behavior
 * (localStorage key, cross-tab sync via `storage` events, in-tab sync via
 * the module-level listener set) is unchanged byte-for-byte; only the
 * button markup below this hook changed.
 */
export default function EstimatorChip() {
  const { estimator, setEstimator } = useEstimator();
  return (
    <div
      className="flex items-center gap-1"
      role="group"
      aria-label="Who's estimating"
    >
      {ESTIMATORS.map((name) => {
        const pressed = name === estimator;
        return (
          <button
            key={name}
            type="button"
            aria-pressed={pressed}
            onClick={() => setEstimator(name)}
            style={{
              height: 28,
              padding: "0 10px",
              borderRadius: 999,
              border: `1px solid ${pressed ? "var(--ink)" : "var(--line)"}`,
              background: pressed ? "var(--ink)" : "transparent",
              color: pressed ? "var(--surface)" : "var(--muted)",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {name}
          </button>
        );
      })}
    </div>
  );
}
