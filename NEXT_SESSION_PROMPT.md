Lost Boys Demolition ops system. Read CLAUDE.md, then DISCOVERY_2026-07-31.md (business ground truth), then
BUILD_PLAN.md (`AMENDED 2026-09-02` block), then the APPROVED spec
`docs/superpowers/specs/2026-09-02-estimate-builder-redesign-design.md` and plan
`docs/superpowers/plans/2026-09-02-estimate-builder-redesign.md`, then the **Session 19 BUILD_LOG entry
(2026-09-08)** — it is the state of record for the branch you are about to finish and gate.

## ▶️ THIS SESSION = the FINAL FIX WAVE of the estimate builder redesign, then Matt's gates

Sessions 18–19 built, fix-looped, and whole-branch-reviewed everything on branch **`claude/estimate-redesign`**
(worktree `.claude/worktrees/estimate-redesign`, from main `41098b2`, head `99d31d4`, 35 commits, pushed to origin).
**Nothing is merged or applied.** The whole-branch review verdict is **"Ready to merge WITH FIXES"** — 0 Critical,
3 Important, every mechanical assertion passing, migration assessed safe. The git-ignored ledger directory
`.superpowers/sdd/2026-09-02-estimate-builder-redesign/` (same machine) holds everything: `progress.md` (every
ruling), `final-review.md` (the verdict + attention-list triage), **`final-fix-wave-brief.md` (the staged first
task — rulings already decided)**, `gate-sequence.md` (Matt's gates, written out), `final-review-attention.md`.

**Implementers = Fable 5.1 (Matt's directive, Session 19). Reviews = Fable. Orchestrator writes nothing in the codebase.**

Sequence (delete nothing; never `git add -A`; pathspec commits only; absolute paths for ledger writes):
1. **Reconcile:** `cd .claude/worktrees/estimate-redesign && git status && git log --oneline main..HEAD | head -3`
   (expect clean, head `99d31d4` + this docs commit); confirm `web/.env.local` exists there.
2. **Final fix wave — ONE implementer (Fable) on `final-fix-wave-brief.md`:** Important 1 (hide `QuoteOverridePanel`
   when any line has `customer_price ≠ 0` + server guard in `updateQuote`), Important 2 (revise CARRIES the parent's
   allocation: `pricesTouched=true`, `quotedPrice`/reason seeded), Important 3 (`listDrafts` degrades, never throws),
   plus the six folded minors. Then **ONE scoped re-review (Fable)** via `scripts/review-package PLAN 99d31d4 HEAD`;
   adjudicate residuals (park with rulings; no second fix wave). Full suites: `cd web && npx vitest run` (≥1143),
   `deno task test` (411, golden intact), `npm run lint` (0 errors / 1 warning), `npm run build` green.
3. **STOP for Matt — gates per `gate-sequence.md`, each on his explicit go, ALL IN ONE SITTING:** (a) migration
   `20260903120000_estimate_redesign_schema.sql` → production via the runbook (`apply_migration` with the exact
   committed SQL; then catalog asserts: estimates 21, line items 18, `estimate_drafts` 0 rows/no policies/no anon
   privs, immutability def has both new columns, `get_advisors` clean, head `20260903120000` = 40); (b) merge
   (prove the merged `web/`+`supabase/` trees byte-identical to the reviewed branch, as Session 15); (c) Vercel deploy
   verify: `/` 307→`/jobs` anon, `/jobs` 200 anon, `/estimates` + `/estimates/new` 200, `/estimates/drafts/<random
   uuid>` 404; `OWNER_AUTH_ENABLED` stays UNSET (dormant); (d) **Matt's phone smoke on ONE real estimate (≥1431)** —
   the checklist in `gate-sequence.md` Gate 4 (draft save on step 2 → URL flips → kill tab → resume from the list;
   line-price edit + reason chip; Save and send lands on the DETAIL page, give it a beat, refresh, PushPanel shows the
   doc; GHL doc lines = typed prices, opportunity value = quoted price; GHL-first draft round-trip keeps the link);
   (e) BUILD_LOG/CLAUDE.md/NEXT_SESSION_PROMPT/memory close; list the five unreferenced files
   (`EstimateBuilder.tsx`, `LineItemCard.tsx`, `ScopePickerSheet.tsx`, `StickyTotalBar.tsx`, `lib/ghl/allocation.ts`)
   for Matt's per-item deletion OK.
4. **Deploy-ordering rule (S1 review + final review):** migration FIRST, then merge+deploy, ~minutes apart — the OLD
   app sends lines without `customer_price` (guard rejects itemized creates until the deploy), and the NEW app throws
   on `/estimates` until the drafts table exists.

**Rulings made in Sessions 18–19 (rework any you disagree with):** Session 18's list is in the Session 18 BUILD_LOG
entry. Session 19 added: W round 3 = durable `ghlIdentity` in the draft payload (not URL carry-through); W round 4 =
the component never calls `history.replaceState` while its own navigation may be pending (`chooseUrlWriter`;
`router.replace` is the sole URL writer while the flip is owed; `handleNewEstimate` navigates-and-returns); the
three Important rulings above; Important 3 overrides the throw-don't-degrade convention for the OPEN drafts path
only; drafts-route "Save and send" lands on detail with the push off-screen (accepted, follow-up).

**After this build:** 8b as the status action + engine manual-phase rules —
`docs/superpowers/plans/2026-09-02-v2-task8b-status-action-staged.md`. Adoption checklist (Matt-owned):
`docs/superpowers/plans/2026-09-02-adoption-sprint-checklist.md`.

## Standing items (unchanged)

**BL-8 (Matt-only):** Slack bot invitations to Crew 1–4; calendar eyeballs 2026-12-15/16 + 2026-12-28/29;
authenticated JOB-1104 re-drag. **Cleanup pending Matt's per-item OK:** branch `claude/v2-task8a-owner-auth` +
worktree `.claude/worktrees/task8a` (merged), its SDD ledger, GHL TEST opportunity `UuTLn5Xg2Bb9EEj4UUBv`.
BL-6 echo-guard design draft awaiting Matt's review. JOB-1107/1108 residue KEPT permanently (do not re-ask).
Dane's owner invite deferred (auth dormant). Session-open metric: Airtable `Estimates` last ID (**372** on
2026-09-08 afternoon, +12 real Fillout estimates since the 2026-09-02 baseline of 360) vs app estimates (21, max
1430, first real ≥1431).

## State

**Production = main at https://lostboysdemolition.vercel.app, still the 8a posture** (`/` 307→`/estimates` anon;
`/jobs/*` owner-gated; `/estimates` open with the picker). Live functions unchanged: `ghl-job-webhook` v25
(flag=false permanent), `crew-night-before` v11, `airtable-client-sync` v29, `integration-dispatcher` v1 (cron `*/5`),
`google-calendar-webhook` v2 (cron `7,37`). **Migration head `20260826180811` (39 applied — the redesign migration
is on the branch only; `estimate_drafts` does not exist in production).** `jobs` = 6 cancelled TEST rows; 0 open
alerts; `SLACK_TEST_CHANNEL_OVERRIDE` ABSENT. Matt = `workforce_profiles` owner/active (sign-in
`matt@lostboysdemolition.com`; dormant once merged). Suites at last merge: web 811/811, deno 411/411 (golden
intact). Branch suites at Session 19 close (`99d31d4`): web 1143/1143, deno 411/411, lint 0 errors / 1 warning,
build green, pricing.ts branch diff empty.
