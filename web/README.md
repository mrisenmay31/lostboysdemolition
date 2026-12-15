# Lost Boys web app (`web/`)

The Lost Boys Demolition web app. It began as the estimate builder (Phase B slice 2) and the same app now
also carries the job dashboard and the manual job ledger. It is a mobile-first Next 16 App Router app for
Dane, Jackson, and Matt to build, revise, and push estimates to GHL, schedule an accepted estimate into a
permanent `JOB-XXXX`, and review job figures. The December 14 direction grows this one application from
the estimate builder. This describes what the code can do. The [pilot access plan](../docs/work/2026-12-14-pilot-access-plan.md)
(design only, nothing built) holds GHL push, scheduling and ledger writes out of Release 1. See the
[December roadmap](../docs/2026-12-14-profitability-roadmap.md) and
[current state](../docs/work/current-state.md) for the current sequence and open checks.

**Live:** https://lostboysdemolition.vercel.app (Vercel project `lostboysdemolition` — project
renamed and URL switched from `lbd-estimates` 2026-08-18; the old `lbd-estimates.vercel.app`
domain is deleted and 404s. Root directory `web`, include-outside-root ON, production branch
`main`)

> **Access, as read on December 14, 2026.** The estimate routes have no login. Identity is a
> device-remembered "Who's estimating?" picker validated server-side against a fixed 3-name allowlist
> (`src/lib/estimator.ts`). The picker records attribution only and is not authorization. The owner
> sign-in layer (magic link and the owner gate on `/jobs/*`) is built but dormant while
> `OWNER_AUTH_ENABLED` is unset, and with it dormant `/` redirects to `/jobs`. A read-only production
> check on December 14 found anonymous HEAD requests to the jobs and estimates list pages returning 200,
> and source review found privileged server action gaps. No mutation was attempted. Keep real costs out of the app
> until restricted access is released and verified. The count of real cost entries is unverified. See the
> "No-login estimate tool" section of the repo-root `CLAUDE.md`, the
> [pilot access plan](../docs/work/2026-12-14-pilot-access-plan.md) and [current state](../docs/work/current-state.md)
> before changing anything about attribution or access.

## Getting started

`web/.env.local` is **not** in git and must be hand-created before local dev — the env guard
throws without it. The required variable names are in `web/.env.example`; values are in the
BUILD_LOG entry for 2026-08-14.

```bash
npm install
npm run dev          # http://localhost:3000
npx vitest run       # test counts are recorded in BUILD_LOG.md, not here
```

## What lives where

| Path | Role |
|---|---|
| `src/app/(app)/estimates/` | Estimate routes: list, `new`, `drafts`, `[id]` detail, `[id]/revise`, `[id]/schedule` |
| `src/app/(app)/estimates/actions.ts` | Estimate server actions (create, status, quote override, push) |
| `src/app/(app)/jobs/` | Job dashboard, `[jobNumber]` detail with `costs` and `revenue` ledger screens, and the exceptions queue |
| `src/app/auth/` | Owner sign-in routes, dormant while `OWNER_AUTH_ENABLED` is unset |
| `src/lib/estimates/` | Domain layer — repo, validate, map, lifecycle, search, builderLogic |
| `src/lib/jobs/`, `src/lib/ledger/`, `src/lib/forecasts/`, `src/lib/profitability/` | Job health, manual ledger, forecast overrides and the profitability calculation |
| `src/lib/workforce/`, `src/proxy.ts` | Owner auth mode, profile checks and the sign-in proxy |
| `src/lib/ghl/` | GHL client, estimate-doc builder, field mapping, push orchestration |
| `src/lib/rates.ts` | `loadRatesConfig()` — reads `pricing_variables` live; never falls back to defaults |
| `src/lib/pricing.ts` | 2-line re-export shim → `supabase/functions/_shared/pricing.ts` |

## Two things not to "simplify"

- **`src/lib/pricing.ts` re-exports the engine; it does not copy it.** The pricing engine is
  golden-tested against all 321 live Airtable estimates to the cent (`deno task test` at the repo
  root). Forking it into `web/` would silently break that gate.
- **`next.config.ts`'s `experimental.externalDir` and `turbopack.root` are load-bearing** — they
  are what let the import above resolve across the `web/` boundary.
