# Current state

Replace the STATE section at session close. Keep history in [BUILD_LOG.md](../../BUILD_LOG.md#entries)
and follow the [agent workflow](../development/agent-workflow.md).

## STATE

**As of December 14, 2026 · Session 25 · Phase 1 pending.** Matt approved the session and review
procedures, the pre-Phase 1 plan update, and one model exception. A separate, fresh, read-only
GPT-6.3 Astra High instance at Standard speed replaces GPT-6.2 Astra for independent Codex reviews.
Claude Opus 5.5 remains paired for sensitive reviews. The primary advisor does no reviews or
execution. GPT-6.3 Astra has no execution, editing, fixing, verification or implementation role.
Claude Fable 5.2 remains advisor-only. Follow the [model policy](../../CLAUDE.md#standing-instructions)
for assignments and boundaries. Approval covers documentation and review routing, with Phase 1 and
all live actions still pending explicit approval.

**Resume action.** Present the scoped Phase 1 kickoff plan and named model assignments to Matt
for approval. The next endpoint is one real accepted bid, one retry-safe job number, and the
first checked roster and coded shifts in the proposed December 14–18 window. Confirm the pilot job,
access and approval roles, travel/loading and other paid-time coding, receipt and approval storage,
and which source checks Matt authorizes. Use the [active plan](../../BUILD_PLAN.md#30-day-implementation-plan)
and [December roadmap](../2026-12-14-profitability-roadmap.md).

**Recovery and local evidence.** The pre-amendment docs checkpoint on `main` is
`cdd5fb943cb80820a5f4fa0be16114e122b12112`. The tree was clean at that checkpoint. Cached parity
was 4 ahead and 0 behind local `origin/main`. No fetch ran. On resume the named agent checks
`git rev-parse HEAD`, `git status --short`, and `git worktree list` to establish live local state.
The earlier code assessment used `97e7bfd` and recorded web 1204/1204, Deno 411/411 including pricing,
and typecheck after Next typegen. Eight database suites could not run without the local server,
pgTAP and pre-existing schema. Session 25 did not rerun those tests. Fresh combined documentation
reviews are pending. No deployment, push or live-account check took place.

**Deployment and evidence gaps.** Session 20 on September 8 recorded the redesigned estimate builder
and job routes live at `d8546c2`. The owner gate had shipped earlier, but owner auth was dormant at
that close. Current live access is unverified. A sign-in flag alone leaves picker writes to check,
along with bid economics and GHL actions. Confirm restricted access before entering real costs.
The pilot and live Gusto, Coast, Calendar, GHL and Stripe handoffs remain pending. Local scratch
simulations cover the forecast, missing shifts, early completion and credit/refund issues listed in
the [regression checks](../../BUILD_PLAN.md#implementation-dependencies-and-regression-evidence).

**Carry forward.** Estimate 1431 document, revise and GHL-first checks, the banner decision,
cleanup and parked items (including the three phone normalization edge tests) are recoverable in [Session 20](../../BUILD_LOG.md#entries) and
`git show 97e7bfd:NEXT_SESSION_PROMPT.md`. Keep BL-8 Slack invitations and BL-6 echo-guard
review open. Margin definitions and agent access are later decisions before margin publication
or the AI brief. The [handoff](../../NEXT_SESSION_PROMPT.md) is the stable entry point.
