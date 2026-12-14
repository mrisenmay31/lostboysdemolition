# Lost Boys Demolition handoff

> **Model policy (Matt, 2026-12-14).** Read "Model assignment and advisor policy" under Standing Instructions in [CLAUDE.md](CLAUDE.md) before dispatching any work. GPT-6.3 Astra and Claude Fable 5.2 are advisor-only. They never edit files, run commands, fix, deploy or review, and all execution goes to explicitly named eligible agents. Each phase opens with model recommendations for Matt. This policy does not start Phase 1. The roadmap below and Matt's direction remain authoritative.

## Profitability planning · December 14, 2026

Start with the [30-day roadmap](docs/2026-12-14-profitability-roadmap.md) or [Google Doc](https://docs.google.com/document/d/19cbwwIBwebFqzSDMa21LvvKAzJsFTBtO8sZo6swuYUU/edit?usp=drivesdk). Matt confirmed the current workflow and chose a hybrid rollout. Test the integrations alongside one manually checked real job. Include both daily budget use and an early warning based on remaining scheduled work in the first release.

At kickoff, verify financial access, choose the pilot job, agree how travel and loading time are coded, and test job-number availability and pre-payroll hours. Confirm access to change approvals and the first crew roster. Treat dates, owners and success thresholds as proposals. The January 12 review should distinguish live results from replays and pending events.

### Background and open decisions

The [second brain and profitability blueprint](docs/2026-12-08-second-brain-profitability-blueprint.md) and Session 21 in [the build log](BUILD_LOG.md) describe the original design. Matt also has a [Google Docs copy](https://docs.google.com/document/d/1w9zL8K87SM-C6rRPvqi7jLucwTFshypIC1RlkXXhm_w/edit).

For the next planning discussion, pick up with Matt on how to define profitability at each level and which actions agents may take. The blueprint records the agreed workflow and the Gusto, Coast, billing, and Calendar checks still needed before automating it.

Session 22 in [the build log](BUILD_LOG.md) records the GBrain review. If Matt wants to try it after a few real closeouts, use the next comparable bid to test whether Jackson can retrieve a relevant, correctly cited field lesson faster than with Obsidian search. GBrain is a candidate for that experiment. The job figures come from the app.

## Prior application handoff · September 2026

For application work, read CLAUDE.md, then DISCOVERY_2026-07-31.md (business ground truth), then
BUILD_PLAN.md (`AMENDED 2026-09-02` block), then the **Session 20 BUILD_LOG entry (2026-09-08)** — it is the
state of record: the estimate builder redesign is LIVE in production.

## Where things stand (end of Session 20, 2026-09-08)

- **Production = main = `d8546c2`** at https://lostboysdemolition.vercel.app. The redesign merged as `89f6f10`
  (42 commits), migration `20260903120000_estimate_redesign_schema.sql` applied as prod version
  **`20260908213512`** (40 applied), plus two same-day hotfixes: `bfe82b8` (unlayered `button{color:inherit}`
  in `globals.css` beat every Tailwind text utility) and `d8546c2` (GHL estimate-DOCUMENT push 422s on a
  non-E.164 phone — `toE164Phone` in `web/src/lib/ghl/phone.ts`). Suites: web 1204/1204, deno 411/411 golden
  intact. Owner auth DORMANT (`OWNER_AUTH_ENABLED` absent) — `/` sends everyone to `/jobs`.
- **Execution model.** Superseded on 2026-12-14 by the Model assignment and advisor policy in CLAUDE.md.
  The Session 20 ruling had been Sonnet implements and Opus reviews, and the Session 19 Fable-implementer
  directive was a one-time exception that no longer applies. Advisors write nothing in the codebase.
- **Estimate 1431** = Matt's Gate-4 smoke (TEST job "Test Job 5", contact "Joe Contractor"): created through the
  drafts path, lines = quoted to the cent, GHL contact `whxAojCHHyXaSnWX4u8T` + opportunity
  `L0fyEetq9mAXe4fXBznT` pushed, **doc push FAILED before the phone hotfix (attempts 1, last_error 422)**.
  **First real estimate ≥1432.** Airtable Estimates max ID 372 at close.

## ▶️ FIRST: finish Gate 4 (the phone smoke remainder), then session housekeeping, then 8b

1. **Ask Matt whether he re-tapped Push on 1431.** Verify in prod: `ghl_push_state` for 1431 has
   `doc_pushed_at` + `ghl_estimate_number`, `last_error` null, `sync_log direction='app_to_ghl'` created/success.
   If not yet: he taps Push once (fields target attaches to the existing opportunity; doc target creates).
   Then his GHL checks: doc lines = $2,260.18 + $2,200.00 as typed, opportunity value $4,460.18, Scope Notes
   list the lines with amounts, no currency in crew-visible scope text. Then Revise on 1431: no "Save as draft"
   control (hint shown), parent allocation CARRIED (prices pre-filled, reason chip seeded). Then the GHL-first
   round-trip (`/estimates/new?ghlOpportunityId=…` → Save as draft → Save → detail shows the identity link).
2. **Matt's rulings owed:** (a) the amber "Line prices are fixed on this version" banner shows on EVERY
   redesign-era estimate detail — keep, or one-word `tone="info"` / muted paragraph
   (`web/src/app/(app)/estimates/[id]/page.tsx`)? (b) per-item deletion OK for the cleanup list in the Session 20
   BUILD_LOG entry (5 unreferenced files, 5 `claude/*` branches, 2 worktrees, the SDD ledger dir, GHL test rows for
   1431 + opp `UuTLn5Xg2Bb9EEj4UUBv`). **Delete nothing without his per-item OK.**
3. **Parked follow-ups (small, models assigned per the CLAUDE.md policy):** 3 edge tests for `toE164Phone` (011-prefixed intl → null,
   11-digit not starting with 1 → null, `+` at non-zero position); narrow `stripGhlIdentity` to the RESET path
   (today it also scrubs `?ghlOpportunityId=` after a FAILED prefill, so a reload can't retry); stale
   `scopeLineHasCurrency` comment in `validate.ts:57`; wrong test name in `wizard.test.ts` (equal-sum case);
   `QUERY_ROW_CAP` ×3; `estimates/[id]/schedule` still zinc-skinned; drafts-route "Save and send" fires the GHL
   push from an unmounted component (give the detail page a beat; don't double-tap Push).
4. **Then 8b** — the picker-side "Mark started / Mark completed" status action + engine manual-phase rules:
   `docs/superpowers/plans/2026-09-02-v2-task8b-status-action-staged.md`. Plan it for concurrent lanes. Models and reviewers
   follow the CLAUDE.md policy, and a migration is a two-review area. Migration + deploy happen in one sitting on Matt's go.
   Adoption checklist (Matt-owned): `docs/superpowers/plans/2026-09-02-adoption-sprint-checklist.md` — the
   business still has 0 real estimates in the app vs 372 in Airtable/Fillout; check the delta at every session open.

## Standing rules that bit this session (read before touching anything)
- **Cascade layering:** any unlayered rule in `globals.css` beats every Tailwind utility. New global rules go
  inside `@layer base`.
- **GHL doc `contactDetails.phoneNo` must be E.164** (the CONTACT create endpoint is lenient — the DOCUMENT
  endpoint is not). Normalize at `push.ts` `toDocContact`, raw fallback so bad input still 422s loudly.
- **MCP `apply_migration` assigns its own version** (S12 + S20 precedent): record both the repo filename and the
  prod version. Never `supabase db push`.
- `scripts/review-package` and ledger writes: absolute paths — the shell cwd drifts between the main checkout
  and the worktree.
- Pathspec commits only; never `git add -A`; delete nothing without Matt's per-item OK.
