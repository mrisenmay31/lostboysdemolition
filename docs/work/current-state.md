# Current state

Replace the STATE section at session close. Keep history in [BUILD_LOG.md](../../BUILD_LOG.md#entries)
and follow the [agent workflow](../development/agent-workflow.md).

## STATE

**As of December 14, 2026 · Session 26 closed · design only, no build, no release.** Written against local `main`, branch `main`, with a clean index.
`48e053cdff88b4bc4cbace3f31e44c8286cc1374` is the pre-close checkpoint. The original close commit is
`fec5c8897f6adda32e113d53a2bbedc92b801185`. Against cached `origin/main` at
`9af8a9efac5fee65ab9d6cc8e36d48cf2f21e6af`, `main` was 18 ahead and 0 behind before the close at `48e053c`, then
19 ahead and 0 behind at `fec5c88`. A later corrective bookkeeping commit to this pair adds one, expected 20 ahead and
0 behind on the unchanged cached ref. These figures come from the cached remote ref with no fetch. The initial live
result at session start was 10 ahead and is a separate fact. Every local commit is Committed and none is Pushed.
Nothing is Deployed or Verified live from this session, no release was made and no rollback was needed.

**Next endpoint.** Matt reviews the Paper boards and either approves the UX/UI or sends fixes. After that he gives a
separate G3 local build go. Nothing is built before both. Release 1 then ends with restricted access and one
separately authorized fresh unscheduled app bid compared with Fillout.

**Resume action.** Open the [pilot access plan](2026-12-14-pilot-access-plan.md), which is the Committed source of
truth. Collect Matt's feedback on the Paper file at https://app.paper.design/file/01M9VVGWPVW4TG4RG7VJY3Q91B
(pages Pa1 Access and estimates with 11 pilot boards, Pa2 Scheduling and labor with 5 later concepts, Pa3 Job
performance with 3 later concepts). Confirm fixes or approval. The 19 boards are samples with no real data. Matt has
not yet approved the UX/UI.

**Decisions by Matt, December 14.** Matt, Dane and Jackson are equals with full financial visibility, including
payroll dollars and margins. Each may enter and correct actual costs and revenue, and any one may sign off labor
reconciliation once those functions are enabled. No payroll admin, published margin or agent access is granted.
Matt said "Go with your recommendation" after the plan, the Q7 request and its clarification. Recorded as G1
accepted. Also recorded is the Q7 design choice for a tightly scoped read-only comparison after a lost
confirmation, allowed only once exactly one authorized saved estimate is verified. A separate repeat G7 and a
scoped G8 are still required, and it gives no live authorization. Q8, a same-bid restart with no surviving draft or
estimate, stays deferred. A manual customer-safe HighLevel quote is the recommendation shown for the later pilot and
authorizes no send or push. The current GHL push carries internal economics and stays held. Release 1 sends nothing,
books nothing and records no actuals or payroll. A later G9 needs its own design and authorization before using
Schedule job on the exact accepted version. That yields one permanent `JOB-XXXX` with baseline revenue, estimated
person-hours and labor dollars, then manual Gusto coding and a reconciliation of all paid hours and dollars. The goal
stays gross margin and profitability by job, crew and company, as evidence for estimating and field efficiency, with
Slack agents on shared authorized context later. No price or margin formula changes.

**Permissions and blocked items.** Matt gave scoped Phase 1, the named model assignments and four read-only checks, all
complete. He also gave local commit permission for the plan-only commits. Nothing else live is approved. That means
no push, deploy, migration, sign-in, probe write, estimate retry, Gusto access, invitation, deletion, or Slack or
other external write. The G2 identity inventory is a separate unapproved read. G3 build, G4 to G8 and G9 each need
their own go. Real costs stay out of the app and the restricted register's location and owner are still open.

**Source evidence.** Eight plan-only commits, `ec08498` through `48e053c`, sit on `9fe7e9b31ef5751e9a4b3421290ca5e1bd1e982f`
and change only the plan file (blob `9a031be29fa65ebb24a41ae137966c57ab383d9c`). Two blind design reviews passed on
base `23e4bdae4b900e409299f2dae7f78dd5c1042529` to head `48e053c`. Claude Opus 5.5 returned APPROVE WITH NITS and the
independent GPT-6.3 Astra, High reasoning, Standard speed reviewer returned APPROVE. All earlier majors and blockers
are closed. Tests are Replay only. Replay at `9fe7e9b` totaled 131 passing offline tests, including 93 Vitest fixtures, 19
filtered-in Vitest action tests and 19 dispatcher tests. Nothing was re-run at close. Commands are in the log entry. No test covers the new controls, a browser or production.

**Access, adoption and checks still open.** The December 14 access check failed. One active owner was observed,
individual accounts are not confirmed, anonymous HEAD requests reached the list pages and privileged action gaps
exist by source. No sign-in or write probe was run. The adoption check found zero real app estimates. The number of real cost
entries is unverified because no real-cost query ran. Keep real costs out of the app until access passes.
Estimate 1431 shows a 422 on its document push with no retry and no document. The app holds 0 real estimates against
495 raw Airtable records, which is a count and not 495 verified bids. Staff Calendar booking is manual and an app
booking can duplicate it. Manually created Gusto projects can be chosen at clock-in. The Gusto export, corrections
and coverage of all paid time are unknown. Register owner and location are pending.

**Local uncommitted drafts.** Fifteen tracked docs besides this file and the log, plus the blank
[pilot worksheet](scheduled-job-pilot.md), remain Local, hashed and unchanged by this close. Their draft check found
fixes still needed, including a stale Fillout requirement and older next actions. The Committed plan and Matt's
December 14 decisions override those broad pilot drafts. Align them to the plan before anyone relies on them.

**Open findings and carry forward.** Two nonblocking items from the neutral GPT-6.2 Sol check are deferred. F8
Minor requires immutable draft-key enforcement with pgTAP in T2 before G4 and a catalog check at G7. N1 Nit covers
the two discard surfaces and a legacy draft missing its key or stamp, which Paper shows and D0 and T4 must verify
before G8. Keep BL-8 Slack invitations, BL-6 echo-guard review, the amber banner ruling and the parked September
items open. Margin definitions and agent access stay later decisions.

**Pointers.** [Pilot access plan](2026-12-14-pilot-access-plan.md), [December roadmap](../2026-12-14-profitability-roadmap.md),
[active plan](../../BUILD_PLAN.md#30-day-implementation-plan), the Session 26 entry in [BUILD_LOG.md](../../BUILD_LOG.md#entries)
and the stable [handoff](../../NEXT_SESSION_PROMPT.md).
