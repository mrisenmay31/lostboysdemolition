// PURE — no I/O, no next/server import. Tested directly; web/src/proxy.ts
// is a thin shell around this so the gating logic itself is unit-testable.

export type ProxyDecision = { kind: "next" } | { kind: "redirect_sign_in"; next: string };

/**
 * `authEnabled` added by the estimate redesign (Session 18, 2026-09-08,
 * plan task A1) — owner auth is dormant by default (BUILD_PLAN "AMENDED
 * 2026-09-02" item 2). When `authEnabled` is false this always returns
 * `{kind:"next"}`, regardless of pathname or `hasUser` — proxy.ts's own
 * short-circuit (before even building a Supabase client) means this
 * branch is normally unreached in practice, but it stays correct here
 * too so the function's contract does not depend on caller discipline.
 * When `authEnabled` is true, behavior is byte-for-byte what this
 * function did before the flag existed.
 */
export function decideProxyAction(pathname: string, hasUser: boolean, authEnabled: boolean): ProxyDecision {
  if (!authEnabled) return { kind: "next" };
  const isJobsRoute = pathname === "/jobs" || pathname.startsWith("/jobs/");
  if (isJobsRoute && !hasUser) {
    return { kind: "redirect_sign_in", next: pathname };
  }
  return { kind: "next" };
}

/** Open-redirect guard for ?next= — only same-origin absolute paths
 *  survive; anything else falls back to "/". Rejects protocol-relative
 *  ("//host") and backslash tricks. */
export function safeNextPath(value: string | null): string {
  if (!value) return "/";
  if (!value.startsWith("/")) return "/";
  if (value.startsWith("//")) return "/";
  if (value.includes("\\")) return "/";
  return value;
}
