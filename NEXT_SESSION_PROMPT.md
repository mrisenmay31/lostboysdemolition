Lost Boys Demolition ops system. Read CLAUDE.md, then DISCOVERY_2026-07-31.md (business ground truth), then
BUILD_PLAN.md (`AMENDED 2026-09-02` block), then the APPROVED spec
`docs/superpowers/specs/2026-09-02-estimate-builder-redesign-design.md` and plan
`docs/superpowers/plans/2026-09-02-estimate-builder-redesign.md`, then the **Session 18 BUILD_LOG entry
(2026-09-08)** — it is the state of record for the branch you are about to gate.

## ▶️ THIS SESSION = finish W (fix round 2), then WAVE 2 of the estimate builder redesign: whole-branch review, then Matt's gates

**FIRST TASK — W fix round 2 (Matt held it at Session 18 close):** dispatch a fresh sonnet implementer on
`.superpowers/sdd/2026-09-02-estimate-builder-redesign/task-W-fix2-brief.md` (three items: no drafts in revise mode;
the one-time draft-route flip becomes a real `router.replace`; `window.scrollTo` on step change), then a scoped
re-review (fable) of that diff. Only then start step 2 below.

Session 18 built and adversarially reviewed every lane (Waves 0 + 1) on branch **`claude/estimate-redesign`**
(worktree `.claude/worktrees/estimate-redesign`, from main `41098b2`, 31 commits, head `ac24f76`). **Nothing is merged
or applied.** The session ledger with every ruling and deferred finding is git-ignored at
`.superpowers/sdd/2026-09-02-estimate-builder-redesign/progress.md` (same machine) — read it first; the
per-lane reports and review packages sit beside it (`task-*-report.md`, `task-W-review-1.md`).

Sequence (Matt's per-step go at every gate; delete nothing; never `git add -A`):
1. **Reconcile:** `cd .claude/worktrees/estimate-redesign && git log --oneline main..HEAD`; confirm `web/.env.local`
   exists there (copy from `web/` if not — the secret guard blocks the agent from copying it).
2. **Full suites** in the worktree: `cd web && npx vitest run` (Session 18 close: 1131/1131), `deno task test`
   (411, golden intact), `npm run lint` (0 errors), `npm run build` (green).
3. **Whole-branch adversarial review** (fable) over `git merge-base main HEAD..HEAD` with the plan's attention
   list PLUS the deferred items in the ledger (Banner `role="alert"` on warning tones; `QUERY_ROW_CAP` ×3;
   `DraftDiscardButton`/`listFilters` placement; wizard footer vs `BottomNav` overlap; `city` has no input;
   picker-hint copy; the migration guard summing jsonb input). ONE fix wave (sonnet) → ONE scoped re-review →
   adjudicate residuals.
4. **STOP for Matt — gates in this order, same window:** (a) migration `20260903120000_estimate_redesign_schema.sql`
   to production via the runbook (`confirm_cost`-free: production apply is `apply_migration`; then catalog
   asserts + `get_advisors`; expect `estimates`=21 and line-item count unchanged); (b) merge (prove the merged
   `web/`+`supabase/` trees byte-identical to the reviewed branch, as Session 15); (c) Vercel deploy verify:
   `/` 307→`/jobs` anon, `/jobs` 200 anon, `/estimates` + `/estimates/new` 200, `/estimates/drafts/<uuid>` 404
   for a random uuid; set nothing in Vercel (`OWNER_AUTH_ENABLED` stays unset = dormant); (d) **Matt's phone
   smoke on ONE real estimate (≥1431)** — the checklist is in `task-W-review-1.md` "Phone smoke must cover"
   (GHL-first link present; draft save → kill tab → resume from `/estimates/drafts/<id>` → save; revise an
   overridden v1 and confirm stored `customer_price` == screen; no iOS zoom on the price field; segmented
   defaults persisted; reason chips → `quote_override_reason`; Record only; breakdown → `estimate_financial_details`;
   Save and send → GHL fields + draft doc with per-line prices as typed); (e) BUILD_LOG/CLAUDE.md/NEXT_SESSION_PROMPT
   close; list the five unreferenced files (`EstimateBuilder.tsx`, `LineItemCard.tsx`, `ScopePickerSheet.tsx`,
   `StickyTotalBar.tsx`, `allocation.ts`, plus `Field.tsx`/`PresetChips.tsx`/`SegmentedControl.tsx` under the
   old `_components`) for Matt's per-item deletion OK.
5. **Deploy-ordering rule (S1 review):** migration and web deploy land together — the OLD app sends lines without
   `customer_price`, so the guard rejects itemized creates from it once live; the NEW app needs the drafts RPCs.

**Rulings made in Session 18 (rework any you disagree with):** zero scope lines → zero stored line items (doc/notes
fall back to "Demolition services"); the six economics inputs are server-derived, dump cost = loads ×
`estimated_dump_cost_per_load` (65); drafts are team-shared, last write wins, no revision guard; health tone map =
live `/jobs` tiers (at_risk→danger, watch→warning); dashed chip = action; Button primary = 50px; business name
persisted only for Contractor; revise breakdown collapsed unless materials/rentals/subs > 0; legacy all-zero lines →
single fallback line in doc + notes (names kept unpriced in notes); web classifier owns `already promoted`;
`listDrafts` caps at 1000 then slices; HealthBanner is a raw div (no `role`); audit timestamps render Denver
(`denverDateTime`); W: `initialStep` prop, `getDraftAny` + redirect for promoted drafts, `/new` → `/estimates/drafts/<id>`
after the first save, Residential/Homeowner seeded as real defaults, primary action stays in the fixed footer;
`OWNER_AUTH_ENABLED` dormant = the ruled state; L1+L2 were one dispatch; S1 owned the `schedule_estimate` fixture fix.

**After this build:** 8b as the status action + engine manual-phase rules —
`docs/superpowers/plans/2026-09-02-v2-task8b-status-action-staged.md`. Adoption checklist (Matt-owned):
`docs/superpowers/plans/2026-09-02-adoption-sprint-checklist.md`.

## Standing items (unchanged)

**BL-8 (Matt-only):** Slack bot invitations to Crew 1–4; calendar eyeballs 2026-12-15/16 + 2026-12-28/29;
authenticated JOB-1104 re-drag. **Cleanup pending Matt's per-item OK:** branch `claude/v2-task8a-owner-auth` +
worktree `.claude/worktrees/task8a` (merged), its SDD ledger, GHL TEST opportunity `UuTLn5Xg2Bb9EEj4UUBv`.
BL-6 echo-guard design draft awaiting Matt's review. JOB-1107/1108 residue KEPT permanently (do not re-ask).
Dane's owner invite deferred (auth dormant). Session-open metric: Airtable `Estimates` last ID (**369** on
2026-09-08; baseline 360) vs app estimates (21, max 1430, first real ≥1431).

## State

**Production = main at https://lostboysdemolition.vercel.app, still the 8a posture** (`/` 307→`/estimates` anon;
`/jobs/*` owner-gated; `/estimates` open with the picker). Live functions unchanged: `ghl-job-webhook` v25
(flag=false permanent), `crew-night-before` v11, `airtable-client-sync` v29, `integration-dispatcher` v1 (cron `*/5`),
`google-calendar-webhook` v2 (cron `7,37`). **Migration head `20260826180811` (39 applied — the redesign migration
is on the branch only).** `jobs` = 6 cancelled TEST rows; 0 open alerts; `SLACK_TEST_CHANNEL_OVERRIDE` ABSENT. Matt =
`workforce_profiles` owner/active (sign-in `matt@lostboysdemolition.com`; dormant once merged). Suites at last merge:
web 811/811, deno 411/411 (golden intact). Branch suites at Session 18 close: 1131/1131 web, 411 deno.

## Standing instructions (unchanged)

Delete nothing without Matt's express per-item approval; never `git add -A`. Every build task gates on adversarial
review (+ runbook cycle for any migration) + Matt's per-task prod-apply/merge yes. Anything applied to Supabase
committed same session. BUILD_LOG entry at every session close. Sonnet implements, the strongest available model
adversarially reviews. Concurrency REQUIRED where it doesn't impact quality/integrity; **pathspec commits only in
shared worktrees** (`git commit -m … -- <paths>`). **Three functions deploy ONLY via the `--no-verify-jwt` +
readback invariant: `ghl-job-webhook`, `integration-dispatcher`, `google-calendar-webhook`.** Pipeline Reference
base `appA7uj7FhnPp9Bvg` = Field Registry / Secrets (names only) / People & IDs.
