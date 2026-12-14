# Current state

This file is a short status record for the Lost Boys work. Replace the `STATE` section in place at each session close. Session history stays in `BUILD_LOG.md`, and the working process lives in `docs/development/agent-workflow.md`.

## STATE

Updated in Session 25 on 2026-12-14. That session changed documentation only. It did not deploy, push, change the application, or touch any live account.

### Scope

The 30-day profitability pilot in `docs/2026-12-14-profitability-roadmap.md`, proposed for December 14 through January 12. Real-job adoption is the first milestone. Estimates, job costs and crew schedules pass through the Lost Boys application, Gusto, Coast, Google Calendar, GoHighLevel and Stripe.

### Evidence and baseline

- The last assessed baseline is commit `97e7bfd` on `main`. The working tree was clean at review. The Session 24 model policy is committed locally at that commit. Whether it has been pushed is not recorded here.
- Current HEAD moves, so read it live with `git rev-parse --short HEAD` and `git status --short`. This file does not record it.
- At the baseline, web tests passed 1204 and Deno tests passed 411, including pricing cases. Typecheck ran after Next typegen.
- Eight database suites did not run, because the local server, pgTAP and the pre-existing schema were unavailable.
- No live or browser proof exists for the pilot.

### Assessment scenarios (scratch only, not run against live data)

- A 104-hour forecast against a 96-hour approved budget showed `on_track`. The roadmap requires an excess to be flagged.
- An old edit allowed a missing Wednesday to look complete.
- An early finish at 88 of 96 hours added $320 of future labor.
- A paid $1,000 invoice with a $100 credit and a cash refund counted as $800. The expected figures are $900 billed and $900 collected.

### Live, replay and pending

| Area | Status | Where to check |
|---|---|---|
| Estimate builder redesign and job routes | Recorded as live at the Session 20 close, 2026-09-08. Not re-verified in Session 25. | `BUILD_LOG.md` Session 20 |
| Forecast and missing-shift rules | Replay only, from the scratch scenarios above | Scratch scenario result only |
| Pilot job | Pending. Not yet chosen. | Roadmap, Dec 14 to 18 |
| Gusto, Coast, Calendar, GHL and Stripe connections | Pending. No real record tested yet. | Roadmap, "Start testing each connection on day one" |
| Estimate 1431 GHL document | Pending. Matt's re-tap, GHL checks, revise check and GHL-first round-trip are still owed. | `BUILD_LOG.md` Session 20, and the `97e7bfd` handoff |
| Slack crew channels | Recorded open at the Session 10 close, 2026-08-25. Backlog item BL-8. | `BUILD_LOG.md` Session 10 |

### Stop point

Work stops before Phase 1. Phase 1 has not started, and this record does not authorize it. Matt approved the process and the plan update. No approval for a build, deployment or live-account change is recorded here.

### Next endpoint

The Dec 14 to 18 baseline in the roadmap. It needs the pilot job, the access and approval decisions, and the time-coding rule listed below. The acceptance test is one job number that connects the accepted bid, the crew roster and the first daily record, with a retry that creates no duplicate.

### Open Matt decisions

These are questions for Matt. Dates, owners and thresholds are proposals until he agrees them.

- **Authorized viewers.** Who may see job costs, budgets and financial routes. Confirm the owner sign-in, and decide whether Dane receives an owner invite as described in `docs/runbooks/owner-promotion.md`.
- **Authorized editors.** Who may enter actuals, revise budgets, approve changes and move finish dates.
- **Pilot job.** Choose one real accepted bid for Dec 14 to 18.
- **Travel, loading and shop time.** Agree which time belongs to a job and how each kind is coded.
- **Job numbers and pre-payroll hours.** Test job-number availability in Gusto and Coast, and daily hours before payroll.
- **Crew roster and paid time.** Confirm the first roster and who records hours per job.
- **Approval authority.** Who approves a budget revision, and where that approval is kept. Signed originals and receipts also need a home.
- **Profit definitions.** Define profit by job, crew and company, and set the margin rules.
- **Agent authority.** Decide what an agent may read, draft, edit or send, and whether to trial GBrain.
- **Cleanup and open items.** Per-item OKs for the September cleanup list, the estimate 1431 items, BL-8 Slack invitations and the BL-6 echo-guard draft review.

### Allowed account checks

Proposed rule. Kickoff checks are read-only and use records the roadmap names. Any write to Gusto, Coast, GHL, Stripe, Calendar or Slack needs Matt's explicit go for that specific action. A replay counts as replay and is never recorded as live.

### Proposed owners and timeline

Proposed in the roadmap and not yet agreed.

- **Finance, Matt.** Check hours against the roster, match expenses and billing, and own the daily exception list.
- **Operations, Dane.** Keep the expected finish current in Calendar, and confirm staffing or schedule changes.
- **Estimating, Jackson.** Verify the accepted bid, and apply prior lessons on site walks.
- **Field team.** Select the job at clock-in and report hours per job.
- **App developer.** Build the missing controls, and test each connection against manual records.

Timeline. Dec 14 to 18, baseline. Dec 19 to 23, first daily release. Dec 24 to Jan 3, reconciliation. Jan 4 to 8, wider trial. Jan 9 to 12, rollout decision.

### Pointers

- The process is in `docs/development/agent-workflow.md`.
- The pilot plan is in `BUILD_PLAN.md#30-day-implementation-plan`.
- The roadmap is `docs/2026-12-14-profitability-roadmap.md`.
- The handoff is `NEXT_SESSION_PROMPT.md`.
- The log is `BUILD_LOG.md`, and the Session 25 entry sits at the top of Entries.

### September history

Historic only. The estimate builder redesign and the owner-gated job routes shipped by Session 20 on 2026-09-08. Its open items stay as pointers. The Session 20 entry in `BUILD_LOG.md` lists the estimate 1431 checks, the cleanup items and the parked minors. The September handoff at commit `97e7bfd` holds the same list and the adoption checklist at `docs/superpowers/plans/2026-09-02-adoption-sprint-checklist.md`. That handoff's execution model is superseded.
