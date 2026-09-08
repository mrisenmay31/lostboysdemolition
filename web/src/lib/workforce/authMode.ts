// ============================================================
// Lost Boys Demolition — web app — owner-auth dormancy flag
// (Estimate redesign, Session 18, 2026-09-08 — BUILD_PLAN "AMENDED
// 2026-09-02" item 2, spec §2 "Identity", plan task A1)
//
// Matt ruled 2026-09-02 that the v2 Task 8a owner-auth layer (magic-link
// sign-in, the `/jobs` layout gate, the `/` flip, and the
// authenticated-owner forecast-override gate) goes DORMANT so Dane and
// Jackson see the whole app with no login — the redesign is meant to
// replace Fillout from a phone, and a sign-in wall is the opposite of
// that. The 8a code itself is NOT deleted or rewritten; every call site
// branches on this one flag instead, so re-arming owner auth later is a
// one-line env change in Vercel, not a code change.
//
// DELIBERATE: an exact-string comparison, not a truthy/falsy coercion.
// `Boolean(process.env.OWNER_AUTH_ENABLED)` would be true for "false"
// (any non-empty string is truthy), which is exactly backwards for an
// env var whose ruled default is OFF — a stray "OWNER_AUTH_ENABLED=0" or
// a typo'd value must fail closed (auth stays dormant), not fail open
// (auth silently re-arms). Only the literal string "true" enables it.
//
// Deliberately NOT tagged `import "server-only"` — this is imported from
// web/src/proxy.ts, which runs in the Edge middleware runtime, not the
// server-only-tagged app-router "server" bundle; a plain pure predicate
// (same posture as @/lib/supabase/proxyDecision.ts) is safe in both.
// ============================================================

/** True only when `OWNER_AUTH_ENABLED` is set to the exact string
 *  "true". Unset, empty, or any other value is dormant (the ruled
 *  default) — see the module doc comment for why this is not a loose
 *  truthy check. */
export function isOwnerAuthEnabled(): boolean {
  return process.env.OWNER_AUTH_ENABLED === "true";
}
