# Lost Boys Demolition — Profitability System Build Plan

## 30-day implementation plan

**December 14, 2026 amendment · Phase 1 scope approved, design only, live actions pending.** The [December 14
roadmap](docs/2026-12-14-profitability-roadmap.md) governs strategy. This section is its active
implementation sequence and supersedes conflicting July–September plans, the [staged Task 8b
design](docs/superpowers/plans/2026-09-02-v2-task8b-status-action-staged.md), and the December 8
blueprint's manual-first sequence. Use the
[blueprint](docs/2026-12-08-second-brain-profitability-blueprint.md) and [BUILD_LOG Sessions
21–24](BUILD_LOG.md#entries) for context. [Current state](docs/work/current-state.md) carries the
replaceable session status. [Agent workflow](docs/development/agent-workflow.md) covers session and
review procedure. Follow the [Model assignment and advisor
policy](CLAUDE.md#model-assignment-and-advisor-policy-matt-2026-12-14) and all project approval and
release gates. On December 14 Matt approved the Phase 1 scope, the model assignments and four read-only
checks, and [current state](docs/work/current-state.md) records those results. Every other live read or
write, release and production change needs its own authorization, and each sensitive build still needs
its design reviews before coding.

**Pilot access plan and status.** The [pilot access plan](docs/work/2026-12-14-pilot-access-plan.md) is the
single source for the pilot's access rules, held operations, gates, tasks, verification and sequence. This
section links to it and does not restate it. On December 14 Matt accepted the plan at G1, including the
read-only completion route for a lost estimate-creation confirmation. It never covers a draft save. The route
applies only after the original G8 authorization has ended. A repeat G7 must then reconcile and prove exactly
one committed estimate against that original authorization. A separately authorized, completion-only G8 then
permits just the readback and Jackson's required Fillout comparison, with zero writes (plan [section
13](docs/work/2026-12-14-pilot-access-plan.md#13-pilot-sequence), step 4). A same-bid restart when nothing
survives (question 8) stays deferred, so that bid stops. Two independent design reviews passed and
implementation has not started. D0 delivered [19 sample screens in
Paper](https://app.paper.design/file/01M9VVGWPVW4TG4RG7VJY3Q91B), 11 for the pilot and 5 and 3 for later
concepts. Matt's feedback and approval of the UX/UI come next. The G2 identity inventory is a separate read
that is not yet approved. G3 needs that UX/UI approval and, separately, Matt's explicit local build go. The
December 14 production access check failed, and no cost count was queried. Later migration, enrollment,
rollout, verification for all three people and live approvals appear in the plan only, and none is granted
here.

**Pilot scope.** Release 1 ends after access is verified and one separately authorized, fresh, unscheduled
bid is built as a local app estimate, with explicit draft saves, and compared by Jackson with Fillout. The
comparison is required. Release 1 makes no automatic adoption or rekey, customer quote, presentation,
acceptance, actuals, payroll, alert, agent or external action. Everything after it is a later handoff (G9)
that needs its own design, review and approval. Release 1 here means this access release and not the daily
view release in Phase 2. Staff keep quoting, booking and running jobs as they do today, outside the app,
and never wait for the pilot.

**Who may do what.** Matt, Dane and Jackson have equal full financial visibility. Each may enter and
correct actual costs and revenue, and any one of them may sign off labor reconciliation, once those
functions are enabled. These are rights and not present capability, because the plan holds each such
function until a gate opens it. Matt administers accounts outside the app. No agent has access or
authority.

**Priority.** Matt confirmed that one Lost Boys application, growing from the estimate builder, is the
primary place to run jobs. The top priority is reliable gross margin and profitability by job, by crew
and for the whole company, used to improve estimate reliability and field efficiency. Reporting keeps the
accepted bid baseline, approved changes and actuals apart, and evidence comes before conclusions. Pilot
totals cover pilot records only. Formal margin definitions and publication of actual margin stay gated
until Matt approves them in Phase 3. No margin definition, price or rate changes. The
[roadmap](docs/2026-12-14-profitability-roadmap.md#from-the-first-shift-to-the-next-bid) walks through the
learning loop with an example.

**First outcome after release 1.** One scheduled job whose record holds the exact accepted price as
expected revenue, the estimated labor person-hours and labor dollars, and shifts by date and worker
attributed to that same job and reconciled to Gusto payroll. Only the later handoff (G9) can reach it. For
the pilot that reconciliation is manual. Staff create the job's Gusto project by hand, and a person checks
attribution and the payroll tie-out. Nothing imports from Gusto or pushes to it automatically. The [scheduled
job pilot worksheet](docs/work/scheduled-job-pilot.md) is an optional blank reference for those later steps
and is not executable now. Only its blank form lives in Git, and real entries never do. Real entries wait
until the handoff reaches worked shifts, and then they go in the restricted manual register. **Matt has not
yet identified the register's secure location or owner. Both are open. Naming them is needed before any
actuals entry, not for release 1 or the earlier handoff steps, and real data waits on that designation.** Dane and staff keep scheduling and running jobs as they do today, and none of that depends
on an agent's permissions. The worksheet adds no new design, formula, policy or permission. Whether Gusto
can supply coded shifts before payroll, and whether a project report matches after payroll, is not yet
proven in this account.

Once the later handoff opens, run one manually checked real job while testing source handoffs in parallel.
Use the deployed estimate builder, scheduling, manual ledger and dashboard as the starting point. Preserve pricing to the cent and
freeze the accepted estimate version, original labor hours, cost allowances, quoted price and original
dates. Only a documented approval changes the current budget. The [July discovery,
§§6–7](DISCOVERY_2026-07-31.md#6-labor-underestimation--confirmed) explains why time attribution matters
and why pricing inputs must be evaluated together. Supabase holds job facts, Obsidian holds company
knowledge, and GitHub holds integration and calculation logic, tests and decisions.

**Pilot sources.** Gusto for crew time and payroll, where workers can select a project that staff first
create by hand in the later handoff, Coast for expenses, Google Calendar for the crew schedule and Dane's
expected finish (official scheduling today is Dane or another person adding the job as a Calendar event),
and GHL for invoicing through Stripe, with checks recorded separately. This supersedes
BILL and direct Stripe as the primary pilot routes, and the September ordering of BILL automation
followed by time. Fillout and Airtable stay in use alongside the pilot. Itemized GHL estimate documents
stay the quote route in principle. The current app push to GHL carries internal economics and stays held.
A manual customer-safe quote in GHL is the recommendation for the later handoff. Matt's final channel
choice is pending, and no send or push is authorized. Crew Calendar and Slack stay private and carry
approved operational details only. Custom customer proposals and replacement billing are not part of this
plan, and each needs Matt's separate approval. Broader v2 Phases 4–6, foreman app and offline
checklists, broad connector rollout, lead intake, legacy retirement, deposit policy, callbacks, client
sign-off and wider calibration remain deferred.

**Learning loop.** Capture the inputs from the first shift against the original versioned accepted bid
and keep approved changes separate. Use the evidence to label each variance an estimating miss, an
execution or process issue, or unknown. Send each verified lesson to a named destination, which is the
next comparable bid or site walk or a field process step, and check the later results. People verify
lessons and approve any change to a bid, formula or field process. No pricing change applies
automatically.

### Phase 1 · Dec 14–18, 2026 · Establish the baseline

Dates in this section and in Phases 2 to 5 are historical planning targets set on December 14. They are not
live work directions, and each step waits for its gates and for Matt's approvals. Phase 1 has two parts.
Steps 1 and 2 are release 1 of the [pilot access plan](docs/work/2026-12-14-pilot-access-plan.md). Steps 3
to 5 are the later handoff (G9), which needs its own design, dual review and Matt's go. Phases 2 to 5
follow that handoff.

Proposed owners are Matt for financial access and reconciliation, Dane for Calendar and operations,
Jackson for the fresh bid, estimating and the Fillout comparison, and foremen and workers for coding and
confirming entries in the later handoff. All dates and owners are proposed. Matt confirms the pilot bid at G8.
At an authorized kickoff Matt confirms, for the later handoff, the job and crew, the paid-time coding policy, where
signed approvals and receipts live, which finance functions are enabled and when, which probes and live
actions are authorized, and whether the proposed thresholds and dates fit crew availability. Kickoff also
scopes the inputs the job, crew and company reports need and lists each unanswered decision with an owner
and date. Kickoff does not revive estimate 1431 or any GHL push. Local repo reads and replays can prepare
the checks. Every live read or write beyond the December 14 read-only checks waits for Matt's authorization
within its scope.

1. **Access before any real record.** The [pilot access plan](docs/work/2026-12-14-pilot-access-plan.md) owns
   the design. It restricts the app to Matt, Dane and Jackson through a server-side check that verifies each
   person, and it holds every operation it does not open (sections 5 and 6). The December 14 read-only
   production check failed. Anonymous list pages answered, source review found server-action gaps that the
   picker does not close, and no sign-in or write probe ran. The default-off `OWNER_AUTH_ENABLED` is
   insufficient even after a page gate is restored because picker-gated writes and related estimate and GHL
   surfaces also need verification. No real-cost count was queried. Verifying the access build, including
   each person's sign-in, is a separate live step under the plan. No real costs go into the app until access
   is verified, and real financial data never goes in Git. Crew Calendar and Slack stay private, and the plan
   inventories their audiences before any later effect.
2. **One fresh bid, built locally and compared with Fillout.** After access is verified, a separate G8
   authorization covers one named fresh, unscheduled bid. Jackson builds it once in the app, with any explicit
   draft saves and one local estimate, and once in Fillout. He compares total, person-hours and labor dollars.
   The comparison is required. Label any variance from evidence and otherwise unknown. Fillout is never
   adopted automatically, nothing is rekeyed into the app automatically and no price moves. The plan's [pilot
   sequence](docs/work/2026-12-14-pilot-access-plan.md#13-pilot-sequence) covers a lost estimate-creation confirmation, a
   resume and a replacement. If an authorization ends with no estimate and no live draft, that bid stops and
   no same-bid restart exists. Release 1 ends when the plan's scope readback passes. The app records no
   customer quote, presentation, acceptance, booking, job number, actuals, payroll or alert for this bid, and
   no agent or outside system is involved. Matt confirms the pilot bid at G8, and no bid is chosen yet. His
   feedback on the D0 screens comes next, and G3's local build go is separate. At the authorized kickoff, refresh the read-only app-versus-Airtable real-estimate
   adoption counts and compare the deltas with the September baseline in
   `git show 97e7bfd:NEXT_SESSION_PROMPT.md`. Current state records the December 14 counts, and the Airtable
   figure counts raw records and not verified bids. Keep the live comparison pending if access is
   unavailable.

   **Estimate 1431 stays separate.** Its document push returned a 422, no GHL document exists and no retry
   ran. That older test carryover is not the pilot bid and is not part of kickoff or release 1. Nothing here
   reuses or cleans it, and any further live read of it needs Matt's separate authorization. The GHL push
   and any retry stay held, because the current push writes internal economics to GHL.

**Later handoff (G9).** Steps 3 to 5 are outside release 1. Each live effect needs its own design, dual
review and Matt's go, and nothing in release 1 pre-authorizes any of it. The plan's [later
effects](docs/work/2026-12-14-pilot-access-plan.md#8-later-live-effects-g9-requirements-before-any-design-can-pass)
and [gates](docs/work/2026-12-14-pilot-access-plan.md#9-gates) are the source.

3. **Quote, accept and schedule one job.** Use a fresh, unbooked bid with the exact customer-accepted
   version, price and scope. The release 1 bid qualifies only if it still meets that test at the grant, and
   otherwise a new eligible bid needs its own authorization. A delivered quote or accepted amount that
   differs from the frozen original stops with no repricing. Nobody imports an old quote or proceeds on an
   existing manual event. A job already booked by hand leaves the app trial for good and is never also
   scheduled in the app. Booking needs one verified owner with exclusive scheduling responsibility from the
   grant through delivery and any recovery, so no duplicate of a manual event can arise. Scheduling then runs
   once through the [app scheduling RPC](supabase/migrations/20260819170000_schedule_estimate_rpc.sql). It
   issues one permanent `JOB-XXXX` and a frozen baseline of the accepted price, estimated person-hours,
   labor dollars and original dates. A read back checks those values before anyone creates the job's Gusto
   project or any shift is coded. A retry must recover the same `JOB-XXXX`, budget and external links
   without duplicating jobs, calendar events or documents. Hold a retry for any ambiguous external write,
   then match the external IDs before proceeding.

   **Pilot trigger.** The recommended trigger, not a decision to launch, is the existing app **Schedule
   job** step on that fresh accepted app estimate once access is cleared. Matt has said he is open to a
   deliberate scheduling trigger, such as a form or something that puts a job on the calendar or creates a
   record. That is openness only and authorizes no build or live action. Staff keep scheduling by Calendar
   event as today. A Calendar event alone cannot meet the Phase 1 acceptance of a permanent `JOB-XXXX` and a
   frozen baseline, so it is at most a historical manual booking and is not the pilot. An earlier accepted estimate or quote is
   never imported, and the app's Record only switch is not an import switch. This adds no pricing rule or
   variance formula. See the [worksheet checkpoint](docs/work/scheduled-job-pilot.md#pilot-bid-checkpoint).

   As read in source at `9fe7e9b`, the app path is Mark as presented, then Record acceptance (a status
   change alone is not acceptance), then Schedule job, which issues `JOB-XXXX` and freezes the baseline.
   That path was exercised live only on August 2026 test jobs. No real job has used it, and no live
   scheduling or rescheduling was run on December 14. Fillout, Airtable and manual Calendar events do not
   enter it. Scheduling queues main and crew Calendar copies and a Slack message, plus a GHL stage update
   where an opportunity is linked. Inbound Calendar sync follows only app-linked events, and the app does
   not support adopting a manual event. Retry-safe job creation does not prove zero downstream duplicates,
   so match external IDs after any retry. It also covers only the job number. Resubmitting a manual ledger
   entry can duplicate a charge or hours, so check before re-entering. Do not invent a `JOB-XXXX`. The
   worksheet's optional legacy reference for a manual event is not a route into this path.
4. **Record the first work date.** After the job exists and its baseline read back matches, Dane confirms
   the dated worker roster, shifts, planned hours and job number. Matt and Dane agree when travel, loading,
   shop, maintenance and training count toward a job and how other paid time is coded. Workers select the
   job at clock-in or a job change. Keep time at job level across scopes and record off days explicitly.
   Record the first shift against the frozen baseline so later variances start from fixed inputs. Capture
   each work date, worker and project hours in the restricted register, using the blank [pilot
   worksheet](docs/work/scheduled-job-pilot.md) as a reference. Keep paid actuals apart from provisional
   daily figures and infer nothing at scope level. Start the company Obsidian vault with estimating
   guidance, procedures and job lessons keyed to `JOB-XXXX`.
5. **Test handoffs alongside the manual record.** Once the handoff opens and with Matt's authorization,
   each source owner checks the first available live record against the following checklist. Record local
   or replay evidence separately and keep unobserved live checks and corrections pending.

| Source | Proof to gather | Manual fallback |
| --- | --- | --- |
| Gusto · Matt and foreman | Name who looks up or creates the job's project before the first clock-in (owner to be decided), then confirm same-day job selection for assigned workers. Verify a dated employee shift is visible before payroll and trace a correction through payroll. The project report may omit hours awaiting payroll. These checks are unproven in this account. | Match daily timesheets to the roster and confirm uncoded hours with the foreman. Label daily labor dollars provisional until payroll reconciles. |
| Coast · Matt and foreman | Confirm job selection and trace one posted charge and a later refund or correction by transaction ID. Surface uncoded charges for assignment. | Match an export or receipt to the transaction ID. Keep unresolved charges visible and unattributed until checked. |
| Calendar · Dane | Trace the app-linked event and its current finish. Change the active job's finish during the authorized test and confirm staffing and workdays while preserving original dates. | Record the dated change and source event ID. Dane confirms the remaining shifts. |
| GHL, Stripe and checks · Matt | Match a GHL invoice, a partial Stripe payment and a later refund or credit when available. Trace a check by its receipt or deposit reference. | Match provider IDs and check records in the restricted register, once designated, before posting entries. |

**Acceptance evidence for release 1.** The plan's access verification results, one authorized local
estimate for the one fresh bid with Jackson's required Fillout comparison, and a passing scope readback.
Add the app-versus-Airtable adoption counts, or mark them pending where access is unavailable. Estimate
1431 is not part of this evidence.

**Acceptance evidence for the later handoff.** One accepted estimate with the exact customer-accepted
version, one permanent job number and frozen baseline, checked roster and first coded shifts, retry
outcome and a source-by-source fallback. A manually created Calendar event alone does not meet this
evidence. Start the 30 days of live use at the first real entry. Whether that means the G8 estimate and
drafts or the first G9 actuals is unresolved and is for Matt to decide. This text makes no choice, and the
question adds no blocker to review, a documentation commit or a push. The December and January windows are
indicative only.

### Phase 2 · Dec 19–23, 2026 · Release the daily view

This phase is a planning target. It starts only after the later handoff gives a real job to watch and after
its own design reviews and approvals. It is not release 1.

1. Add authorized start and field-complete controls using the existing status and outbox architecture
   where applicable. Coordinate the [Calendar
   handler](supabase/functions/google-calendar-webhook/handlers.ts) and its [inbound
   RPC](supabase/migrations/20260824151000_calendar_inbound_rpcs.sql) as one behavior change. Active-job
   extensions revise expected dates and remaining shifts while preserving the original schedule and
   budget. Use a versioned budget revision or checked register feeding the comparison. Record approval
   date, effective date, approver, source evidence, approved price, hours and cost changes. Show pending
   additions and expected effects separately.
2. Apply the readiness checklist below on each workday. Calculate expected finishing hours from
   confirmed hours plus each remaining worker's planned shift hours. Show hours for the day, cumulative
   hours and original and approved budget use. Warn as soon as a credible projection exceeds approved
   hours. Missing prior shifts pause a firm projection. If confirmed hours and known nonoverlapping
   future planned shifts already exceed the budget, show a provisional overrun warning and identify
   all gaps. Leave missing hours unknown and keep the forecast stop in effect. Dated roster coverage
   supersedes the staged 8b seven-day freshness thresholds and freshness based on recent edits. The [engine's unused-budget
   fallback](web/src/lib/profitability/calculateJobHealth.ts) and staged 8b's automatic terminal
   forecast-equals-actuals rule are superseded. Unknown remaining work stays unknown. Field completion
   ends future-shift projections and keeps unresolved costs and billing visible.
3. Show the exceptions first, with affected dates and figures, source completeness, provisional amounts,
   owner and next action. Persist idempotent daily history by job and work date through a scheduled
   refresh or approved operator-run daily process independent of page visits. Store the timestamp,
   inputs or source references and correction history. Repeated runs and late corrections preserve one
   current daily result and auditable revisions. Use the same figures in the dashboard and later brief.

**Acceptance evidence.** Reproduce the regression cases below. Save a dated comparison after a missing
shift, a late correction, an approved addition and an active Calendar extension. Rerun the daily update
and check history without loading the page. If automation is unavailable, Matt uses the checked daily
register and logs expected shifts with Dane.

### Pilot readiness checklist

Check each `JOB-XXXX` and business work date against the dated roster and original and approved
baseline. Record source references, which work dates are complete, the owner and the next action for
each gap. Status applies to the affected figure or action.

| State | What to check | Action and evidence |
| --- | --- | --- |
| Stop | Unverified financial access, ambiguous job identity, or duplicate risk on scheduling or import. | Block sensitive entry or the affected write. Use the restricted record once designated, confirm access or resolve IDs and document the retry result. |
| Stop | A worked shift has missing hours, a rostered shift is unexplained or partial, or remaining work is unknown. | Withhold a firm forecast. Show the last complete work date and the gap. Confirm the dated roster and shifts with the foreman. A blank stays unknown. A Tuesday edit cannot clear missing Wednesday hours. |
| Warn | Firm projected hours exceed the approved budget, or confirmed hours plus known nonoverlapping future shifts already exceed it with gaps outstanding. A schedule extension changes remaining work, an addition awaits approval, or a source is provisional, late or unmatched. | Show the expected effect and source date. Label an overrun with gaps as provisional, list the missing inputs and keep the firm forecast stopped. Dane confirms planned shifts and Matt checks approvals or matches the source. Show obligations and incomplete inputs through reconciliation. |
| Clear | Expected shifts have checked hours or a documented off-day outcome, source entries are matched or traced to a checked fallback, approvals are on file, and the forecast basis is explicit. | Save the dated result and evidence. Corrections return to the worked date with a source reference and audit trail. |

### Phase 3 · Dec 24, 2026–Jan 3, 2027 · Reconcile and close

This phase is a planning target that follows the later handoff and its approvals.

Matt checks Gusto hours against the roster on worked days, reconciles all paid hours including other-job,
non-job and uncoded time, and ties posted costs and billing to source evidence. Daily labor dollars stay
provisional until payroll reconciles. Any one of Matt, Dane or Jackson may sign off the reconciliation once
that function is enabled, and a later correction reopens it and needs a new sign-off. [Sign off](docs/work/scheduled-job-pilot.md#operator-checklist) only when all paid hours and payroll dollars reconcile, every correction has evidence and nothing remains unresolved. Keep durable source and transaction
identifiers and link adjustments to their originals. Use the same match when a manual row later arrives
by import. Keep the checked register until credits, refunds and uncoded transactions can be reconciled
reliably. Match a GHL invoice to its Stripe payment, deduplicate deliveries, and keep invoice,
collection, credit and refund events distinct while handling partial payments and checks. Preserve
original postings and audit late corrections.

Dane confirms field completion when work ends. Matt closes financially after payroll, costs, billing and
outstanding commitments reconcile. Preserve committed and actual cost figures separately through
completion. Track approved price, amounts billed and collections separately. Pause margin publication
until Matt approves earned revenue, labor burden, overhead and shared-crew treatment, then tie one job,
one crew and company totals to the books.

Capture a dated Obsidian lesson with job number, evidence, who verified it, remaining uncertainty and
its destination, which is the next site-walk question, bid decision or field process step. Label each
variance as an estimating miss, an execution or process issue, or unknown, and leave it unknown when
the records do not prove the cause. **Acceptance evidence.** Source-matched ledger with
corrections and open items, field-complete and reconciliation statuses, and a linked lesson. For holiday
gaps, use the checked manual ledger and a labeled replay. Keep live proof pending until an actual
closeout or correction occurs.

### Phase 4 · Jan 4–8, 2027 · Expand and automate the slowest verified handoff

This phase is a planning target that follows the first reconciled job and its approvals.

After the first job reconciles, add a second job or crew. Filter reporting by job, crew, company, status
and dates. Label pilot totals as covering pilot records only. Separate activity in a period from
lifetime totals for jobs active in that period. Count
shared labor and costs once in the company total. Matt chooses the slowest measured handoff with a
verified source and correction path. The app developer automates that one handoff and compares original,
corrected and retried imports against the checked manual ledger. Continue manual entry or checked
exports for the remaining sources. Document any connector blocker with its evidence.

With reliable data and Matt's approval of agent access and permitted actions, trial a read-only brief on
approved records. Cite the job, figures, source dates, last complete date and Obsidian evidence.
Separate approved additions from unexplained variance and avoid speculative blame. Save the reason
behind a correction and test it on a second job. Use direct Obsidian search first. GBrain is optional if
a small comparison demonstrates faster retrieval or better results at equal accuracy.

**Longer direction.** The longer direction is Slack conversations with agents that hold different
responsibilities and draw on one shared body of approved job facts and verified field learning. They
propose improvements for human verification. This states intent and grants no authority. No agent has
access today, the gated read-only brief is the first test, and crew channel limits stay in force. Any
further access or action needs Matt's approval and the required dual review.

**Acceptance evidence.** Second job or crew, filter and allocation tie-outs, and a corrected import with
zero added duplicates or a documented blocker. Continue the checked report if the connector stalls or
keep brief evidence pending if data or permissions are unresolved.

### Phase 5 · Jan 9–12, 2027 · Decide what can roll out

This phase is a planning target. Its dates slip with the gates before it, and release 1 is judged by its
own scope readback, not by these tests.

Matt reviews each result as **verified live**, **demonstrated by replay**, or **pending**. Assign an
owner and review date to each pending payroll, closeout, live warning, comparable bid or brief. Review
the following proposed evidence:

- Aim for 90% of expected shifts coded by next workday over ten worked days. Flag every gap and
  reconcile all paid time.
- Show a live warning before actual hours exceed the approved budget, the shifts driving it, and Dane's
  response. Replay the case if live conditions have yet to produce one.
- Tie hours, charges, billing, collections and corrections to source IDs. Prove retry and manual/import
  deduplication, shared-crew allocation, and period versus lifetime totals.
- Have Jackson use a verified lesson on the next comparable bid, or Dane use it in a field process,
  and record what changed and the next result. Compare absolute percentage errors across comparable work over time. Repeated evidence can support a
  calculator proposal with sample bids, versioned GitHub tests and approvals. Preserve each bid's
  formula version and the accepted baseline. Track the second-job AI correction test independently.
- Continue the manually checked workflow where evidence remains pending. Complete 30 days of actual live
  use beginning at the first real entry (the unresolved question under the later handoff evidence above), even if that extends beyond January 12. Full rollout requires
  daily coverage across active jobs, reconciled job, crew and company figures, and evidence of lessons
  reused on later bids.

### Implementation dependencies and regression evidence

The sensitive builds below require two independent design reviews before coding, two independent
reviews of the resulting changes, and independent fix re-review. Follow [the model
policy](CLAUDE.md#standing-instructions) and [agent workflow](docs/development/agent-workflow.md).

| Phase | Sensitive work |
| --- | --- |
| 1 · Baseline | Authentication and financial permissions, migrations and data integrity for the access change, labor and payroll attribution, and any change to scheduling identity or its database constraints. The pilot access plan sets the gates and reviews for the access work. |
| 2 · Daily view | Budget revisions and approval permissions, Calendar handler and database changes, labor forecasts and daily history integrity. |
| 3 · Reconcile | Payroll and labor correction, invoice and payment reconciliation, and changes to financial calculations or ledger integrity. |
| 4 · Expand | Selected import and its deduplication and correction path, any financial reporting or allocation calculations, and AI access and permissions. |
| 5 · Evaluate | Any proposed automated estimating formula change, with reviews of the design and implementation before it reaches future bids. |

Dates are historical planning targets. Wait for the applicable reviews and approvals before coding or
releasing each change. While a gate is pending, real figures wait. Provisional figures go in the
restricted manual register only once Matt designates it and the later handoff has reached worked shifts.
Hold publication of affected totals and keep agent access disabled until approved.

- **Baseline.** Access and permissions implementation owns auth policies and sensitive entry points, with
  its tasks, owners and verifiers set in the pilot access plan. In parallel Jackson owns the release 1 bid
  and Fillout comparison. Dane owns roster and Calendar evidence and Matt owns the source checks, both in
  the later handoff. The restricted financial register's secure location and owner are not yet identified.
  Real financial entry in the app waits for access verification. In the later handoff the accepted bid
  precedes scheduling, and the job number precedes live job-coded records.
- **Daily release.** Agree the job/date, roster, approval, source ID and daily-result interfaces first.
  Then run disjoint lanes for status/Calendar backend, ledger/approval and source mapping, forecast and
  daily history, and dashboard presentation. Assign exact paths at kickoff and give shared schema and
  server-action files one owner per change. Integration and independent verification follow the shared
  interfaces and task reviews.
- **Reconciliation and expansion.** After the shared record exists, Matt owns the source tie-outs, Dane
  owns field completion and the lesson facts, and Jackson owns the next-bid check. Reporting
  verification can run alongside the selected import once measured manual effort and matched source
  evidence establish which handoff to automate. The read-only brief waits for data and access approval. Rollout waits for the
  reviewed evidence and applicable release gates.
- **Observed local simulations only.** Convert these observations into regression checks. With 88 hours
  worked against 96 approved and 16 planned remaining, finishing hours must be 104 and warn of the
  eight-hour overrun. The current simulation reported `on_track`. A Tuesday edit must leave the missing
  Wednesday shift visible and its firm projection paused. With 88 worked against 96 approved after
  field completion, future labor must be zero. The current simulation adds $320 at $40 per hour. A $1,000
  invoice paid in full with a linked $100 credit and $100 refund currently reports $800. Preserve the
  source trail and assert separate $900 net billed and $900 net collected when the credit reduces
  billing and the refund returns the same $100 to the customer. These simulations establish neither live
  source behavior nor adoption.
- **Provisional warning acceptance case.** With 88 confirmed against 96 approved, an unresolved
  prior shift and 16 known nonoverlapping future hours, show a provisional overrun of at least
  eight hours. List the missing shift and keep the firm forecast paused.

---

## Historical plans and decisions

Everything below records earlier plans and decisions for reference. For current dates, dependencies,
vendor assignments and launch gates, use the December 14 implementation plan above.

> **Original plan ruling, 2026-07-30.** Matt designated this file the official build plan,
> superseding `OPS_ROADMAP.md` (2026-07-15). Keep amendments in this file.
>
> ## ⚠️ AMENDED 2026-07-31 — read `DISCOVERY_2026-07-31.md` first
>
> A full discovery pass against the *business* (Matt's workflow overview, 45 answered questions,
> and four exported datasets — Stripe, BILL, Gusto payroll, GHL invoices) invalidated several
> assumptions below. **The 0–9 phase numbering is retired and replaced by the A–G + Track B
> structure in "Revised phases (2026-07-31)".** Sections below that predate the amendment are kept
> for provenance and are marked where superseded.
>
> **The single most important finding:** a deliberate dump-fee pad (~$221k/yr) has been almost
> exactly financing a labor estimating shortfall (~$246k/yr). Every number in the pricing engine is
> wrong; they cancel. **No pricing input may be corrected in isolation, and no quoted price may
> move.** See `DISCOVERY_2026-07-31.md` §7.

## ⚠️ AMENDED 2026-08-18 — Profitability Program v2 ratified

> **Historical for the pilot.** The December 14 plan above supersedes the direct Stripe and BILL routes
> in this block as the primary pilot paths.

Matt reconciled two Codex-authored program documents against this plan and ratified the result.
**The canonical implementation program for the profitability build is now
`docs/superpowers/plans/2026-08-18-live-job-profitability-health-dashboard-v2.md`** (landed with
five approved adjustments folded in; Version 1 is archived at
`docs/archive/2026-08-18-live-job-profitability-health-dashboard.md`). The design spec it cites
(`docs/superpowers/specs/2026-08-18-live-job-profitability-health-dashboard-design.md`) is input,
superseded by the v2 decision ledger where they conflict. The v2 program absorbs and re-specifies
Phases C, E, F, and G below, and Phase D per the decision that follows. Decisions ratified today:

1. **Job-creation authority moves to app-side scheduling.** Quote Accepted becomes pre-job;
   scheduling in the estimator app mints `JOB-XXXX` and freezes budget v1. Phase A's GHL
   Quote-Accepted minting stays **live** until v2 Task 4 ships, then is flag-disabled
   (`ENABLE_GHL_ACCEPTANCE_JOB_CREATION=false`) and never re-enabled, including during rollback.
   Precondition on the v2 Phase 1 gate: Matt's phone smoke + one real estimate through the builder.
2. **Two-way Google Calendar sync is a real requirement** (not descoped). It ships with a full
   channel lifecycle — registry, expiration timestamps, renewal before expiry, overlap
   deduplication, renewal-failure alerts, periodic reconciliation fallback — as its own gated
   sub-slice of v2 Phase 1.
3. **Phase D is DECIDED — split D1/D2** (verbatim wording below; closes the last 🔴 blocking
   decision).
4. **Scoped auth returns.** Real Supabase Auth for foremen + Dane's financial routes via an
   isolated `workforce_profiles` boundary (BL-7 resolved by v2 Task 0B before any account
   exists); the estimate tool keeps the no-login picker; `actor_assurance` records which kind of
   identity performed each action.
5. **Direct Stripe invoicing + Synder→QBO reaffirmed.** GHL receives pipeline stages and deep
   links only — never invoice authority. Stripe native auto-reminders + the weekly AR digest are
   **deferred, not dropped**: owner Matt (CFO — chases AR personally today); activation once
   `stripe-webhook` is live with real invoices flowing (v2 Phase 5 gate).

### Phase D decision (Matt, 2026-08-18, verbatim)

> Phase D1 — Unblocked: canonical job-time schema, manual/CSV import, foreman approval, Dane
> override, labor-cost attribution, audit history, and provider-neutral adapter contract.
> Phase D2 — Deferred: vendor evaluation and production connector.
> Any future vendor must automatically accept JOB-XXXX and return corrected/approved job-coded
> time. ClockShark, busybusy, a custom application, and other providers may be evaluated against
> the same contract. Gusto remains payroll, while the Gusto timekeeping/add-on question stays
> parked until vendor evaluation.

The 2026-08-18 landing pass executed only the documentation portion (this amendment, the v2 plan
landing, CLAUDE.md updates). **v2 Task 0A is not yet complete** (its runbook is unwritten) **and
Task 0B — the BL-7 auth migration — is not implemented or verified.** No production migration or
application code shipped in that pass.

**⚠️ Superseded same day — Phase 0 SHIPPED 2026-08-18 (later session).** Task 0A is complete
(`docs/runbooks/profitability-schema-validation.md` written; deploy invariant recorded in
`CLAUDE.md`) and Task 0B is implemented, branch- and production-dry-run-verified, and **applied to
production** (migration `20260818143000_workforce_auth_boundary.sql`; `workforce_profiles` live
with RLS + 2 policies; `handle_new_auth_user()` pinned and rewritten — **BL-7 is CLOSED**). See the
2026-08-18 Phase 0 entry in `BUILD_LOG.md`. The paragraph above describes the docs-only landing
pass earlier that day and is kept for provenance.

## AMENDED 2026-08-25 — the Job Dashboard is the web app's home surface

Matt's decision (2026-08-25): the Job Dashboard (v2 Task 6) is the **main web app**, and the
estimate tool becomes a section within it, reachable from the dashboard's navigation — the
reviewed dashboard prototype's header IA (Dashboard / Jobs / Schedule / New Estimate) is the
navigation model. Today `web/src/app/(app)/page.tsx` redirects `/` → `/estimates`.

**Sequencing (decided same day): the `/` flip to the dashboard happens with v2 Task 8, not
Task 6.** The deployment is network-open with no login, and the dashboard carries real
profitability data — it must not become the front door before the financial routes are
auth-gated. Concretely:

- **v2 Task 6** builds the dashboard at `/jobs` and adds an "Estimates" section link to the
  shared `(app)` navigation; `/` keeps landing on `/estimates`.
- **v2 Task 8** (owner auth) flips `/`: an authenticated active owner lands on the dashboard;
  everyone else continues to `/estimates` (the no-login estimator picker flow stays reachable).

## AMENDED 2026-08-27 — v2 Task 8 split 8a/8b; owner auth ships first

Matt's Session-14 rulings: (1) ratified Task 8 splits into **8a** (owner
auth + `/jobs` financial-route gating + the `/` flip — shipped Session 14
with Task 9) and **8b** (the authenticated foreman mobile checklist area —
its own follow-on session, carrying the Phase 3 gate and the backlogged
alert `action_path` migration); (2) owner promotion covers **Matt now,
Dane later** (runbook: `docs/runbooks/owner-promotion.md`); (3) sign-in is
**email magic link** with `shouldCreateUser: false` (invite-only — the
deployment stays network-open for `/estimates`, while `/jobs/*` now
requires an active owner session).

## AMENDED 2026-09-02 — adoption checkpoint RULED; estimate builder redesign APPROVED and builds first

> **Historical.** The December 14 plan above supersedes this block's 8b scope, its BILL-then-time
> automation order and its dormant owner-auth stance. Its adoption findings stay as history.

Session 16 (docs-only) assessed the whole build against this plan's scope. Finding: ~half the v2
program is live and **none of it is in use** — 0 real estimates in the app vs 64 real Fillout
estimates since 2026-07-31; 0 real jobs; Dane never invited; no foreman accounts; Slack bot not in
the crew channels. **Matt's ruling on direction:** adoption sprint before v2 Task 8b; **the
profitability dashboard is the product**, everything else feeds it; bare bones first, manual
entry acceptable, automation later, features added along the way.

**Session 17 rulings (Matt, 2026-09-02), all recorded here:**
1. **8b scope** → replace the foreman checklist area with a picker-side **"Mark started / Mark
   completed" action** on job detail (status RPC + GHL stage projection via the existing
   dispatcher). Foreman auth/offline queue/photos/SMTP/`submit_job_checklist` → backlog.
   Plan staged: `docs/superpowers/plans/2026-09-02-v2-task8b-status-action-staged.md`.
2. **Who enters actuals** → anyone with app access (Matt, Dane, Jackson; foremen via them).
   Consequence, ruled: **owner auth goes DORMANT behind `OWNER_AUTH_ENABLED` (default off)** —
   the 8a code stays; `/` → `/jobs` for everyone; no separate logins. Picker stays
   Dane / Jackson / Matt.
3. **Quote delivery** → the **GHL estimate document, itemized scope lines with prices**; the
   app's GHL push replaces Fillout→GHL rekeying. That is the adoption pitch.
4. **Engine in the manual phase** → status-aware freshness (only `in_progress`), 7-day
   thresholds in one constant block; completed/invoiced/paid → forecast = actuals. (Builds with 8b.)
5. **THE ESTIMATE BUILDER REDESIGN BUILDS FIRST** (Matt: "before we get to 8b"). Approved spec:
   `docs/superpowers/specs/2026-09-02-estimate-builder-redesign-design.md`; approved plan:
   `docs/superpowers/plans/2026-09-02-estimate-builder-redesign.md`; approved mockup
   `docs/prototypes/2026-09-02-estimate-builder-approved.html`. Four steps Job → Client →
   Financial → Review; scope names the customer lines, hours/dumps entered once; total bid
   computed, lines broken out with **editable prices** (line sum = quoted price, reason chip);
   one "Other job costs" field with breakdown; "Profit margin" chips + true margin; dates on
   Job; **Save as draft on every step → server-side `estimate_drafts`, promoted on finish**;
   dashboard-prototype tokens app-wide as placeholders (logo + palette swappable); `/jobs`
   re-skinned, styling only. Build starts Session 18.
6. **v2 Phases 4–6 frozen as backlog.** Milestone = 30 days of real jobs through the manual loop,
   then automate the most painful step (bet: BILL / Task 14, then time / Task 13).
7. **Adoption sprint checklist** (Matt-owned, no-code):
   `docs/superpowers/plans/2026-09-02-adoption-sprint-checklist.md` — Slack bot invites, phone
   walkthrough, Jackson's timed side-by-side, cutover date + mandate, weekly actuals ritual,
   the Airtable-vs-app metric (baseline Estimate ID 360 / app ≥1431).

Scope gaps this plan names but v2 does not (Track B lead intake, Phase G calibration loop,
Fillout/Airtable/Zapier retirement criterion, deposit policy, callbacks, client sign-off) remain
**open, not dropped** — the cutover mandate in the checklist is the first retirement criterion.
Full record of the checkpoint: `docs/superpowers/plans/2026-09-02-adoption-checkpoint-assessment.md`.

## Context

Lost Boys wants a closed loop: accurate estimate → tracked actuals → job-level profitability → calibrated back into pricing. Today none of that exists in software.

The audit found the current system is **not a broken build — it's an unstarted one**:

- **Real work happens outside the repo.** Daily operations run on Fillout (bid calculator + 3 foreman checklists), Google Calendar, Slack crew channels, and GHL/Stripe for payments. The Airtable Jobs pipeline and Supabase stage functions are scaffolding.
- **Live data:** Estimates 296 records, Clients 989, Jobs **9** (5 named "Test Job"). The `Estimates` table holds all real volume and has *zero link* to Jobs.
- **Zero actuals exist anywhere.** Airtable `Expenses` 0 rows, `Change Orders` 0 rows, actual cost fields empty. Supabase `labor_actuals` 0, `expense_actuals` 0, `time_entries` 0. Every variance field reads −100%.
- **The estimate chain has never computed.** 5 pricing defaults were never set, so `IF({Target Margin Percent}, …)` returns blank on every record. That is why code bills off `Total Bid` — `Final Estimated Price` is empty.
- **Two variance formulas are hard-broken** (`isValid: false`, referencing deleted fields).
- Time tracking fails for one specific reason: Gusto projects must be created by hand and selected from a list, so crews skip it.

Because there is almost nothing to preserve, this is a **greenfield rebuild on Postgres** carrying forward only data: 989 clients, 296 estimates (pricing history), 51 legacy jobs (scope calibration), 19 scope definitions, 5 pricing variables.

### Decisions already made by Matt
- Supabase Postgres is source of truth. Dane/Jackson work in GHL, not Airtable.
- Direct Stripe invoicing, with the invoice link surfaced in GHL.
- Fillout may be replaced, provided the replacement is mobile-friendly.
- GHL needs edit capability for scope changes, change orders, and pricing.
- An internal estimate is **always** created, even when no formal proposal is sent (this is Path B — it means every job has a variance baseline).

### Resolved blockers (previously open since May)
- **Gusto has no public project-tracking read API.** It *does* publish `POST /v1/companies/{company_uuid}/time_tracking/time_sheets` for pushing classified hours in. → We own time capture; we push to Gusto for payroll.
- **BILL Spend & Expense v3 API is fully capable**: `POST /v3/spend/custom-fields` (selector with `allowCustomValues: true`), `PUT /v3/spend/transactions/{id}/custom-fields`, and webhook subscriptions. → Job codes are created automatically at scheduling time.

---

## Target architecture

| Layer | Choice |
|---|---|
| Source of truth | Supabase Postgres (`eiqqqwajmcpcwhvxxnhx`) |
| App | Next.js on Vercel, PWA — mobile-first for field use |
| Auth | Supabase Auth (employees, foremen, admins) |
| Estimators/office | GHL opportunity = headline numbers + links; deep work in the app |
| Field | PWA: crew clock-in + 3 job checklists |
| Owner/CFO | Profitability dashboard |
| Payments | Stripe direct; link surfaced on GHL opportunity |
| Payroll | Push timesheets → Gusto |
| Expenses | BILL Spend & Expense webhooks → auto job-coded |
| Scheduling | Google Calendar (retain) |
| Notifications | Slack crew channels (retain) |

**Retired:** Airtable (post-migration), Fillout, Zapier, the 11 Airtable automations, and edge functions `receive-airtable-webhook` / `push-to-airtable`.

### Three design decisions that fix root causes

1. **Estimates are immutable versioned snapshots.** `estimates` rows are never updated; a change order writes a new version. Variance always compares actuals to the *accepted* version. This permanently removes the `Total Bid` vs `Final Estimated Price` ambiguity.
2. **All money math lives in TypeScript, not formula fields** — unit-tested, one implementation, no silent breakage.
3. **Actual labor cost uses real per-employee pay rates** (`users.hourly_rate`), not the standard $26. Yields both an efficiency variance and a rate variance. Standard rates remain for *estimating* only.

---

## Data model (new schema, `app` namespace)

Core: `clients` · `jobs` · `job_scopes` · `scope_library` · `scope_library_versions` · `estimates` · `estimate_line_items` · `change_orders` · `invoices` · `invoice_line_items` · `time_entries` · `expenses` · `users` · `crews` · `pricing_variables` · `job_events`

Key points:
- `jobs.job_number` — `JOB-XXXX`, the universal key across Stripe/GHL/BILL/Gusto/Slack. **One key format everywhere** (today `job_events.job_id` stores record IDs while `jobs.airtable_job_id` stores `JOB-1005` — nothing joins).
- `job_scopes` is the join enabling **per-scope attribution** — the missing substrate for the feedback loop.
- `time_entries` carries an optional `job_scope_id`. When absent on a multi-scope job, hours allocate pro-rata by estimated hours and are marked `attribution: 'derived'` vs `'measured'`. **Calibration only trusts `measured`.**
- Existing Supabase `users`/`crews`/`time_entries` (0 rows, well-designed) are reused as the starting point rather than rebuilt.

---

## Phases 0–9 — ⚠️ SUPERSEDED 2026-07-31

> **Retired by "Revised phases (2026-07-31)" above.** Kept for provenance. Do not plan from this
> numbering. Known defects found during discovery:
> - Phase 1's "seed `scope_library.default_materials_cost`" **is not doable** — no reference list
>   exists, materials are estimated from experience, and the field is empty on all 19 scopes. It is
>   a Phase G *output*, not a migration input.
> - Phase 2's two blocking decisions were framed around a `Dump Fee Buffer` field and a broken
>   formula chain that **do not exist in the live base** (both belong to `Jobs (old)`).
> - Phase 4's crew clock-in PWA was premised on crews not clocking in. **They do, reliably** — the
>   failure is Gusto project creation, which has no API.
> - The "GHL opportunity = headline numbers + links" premise is **false today**; GHL is not used for
>   pipeline tracking at all.

Each phase ends in something usable. Phases 1–4 are the critical path to a real profitability number.

### Phase 0 — Foundation & safety
- Reconcile repo with production: commit missing `airtable-client-sync`, the true `airtable-job-created` v21, and the Airtable automation scripts. **The repo is currently a liability — redeploying from it regresses production.**
- Design RLS policies and enable RLS on `sync_log`, `client_sync_state`, `job_events`, and the actuals tables. Currently 989 client records are readable by anyone with the anon key, and all 7 edge functions run `verify_jwt: false`.
- Stand up Next.js + Vercel skeleton, Supabase Auth, provision first admin.

### Phase 1 — Core schema + data migration
- Build the schema above via `mcp__Supabase__apply_migration`.
- Migrate 989 clients (dedupe against `client_sync_state`), 296 estimates as historical pricing data, 51 legacy jobs, 19 scopes, 5 pricing variables.
- Legacy mapping traps to handle: old `Lead / Request` vs new `Lead-Request`; crew names (`Nick (Crew 1)`) vs `Crew 1`; `Line Item 1–5` multiline text → normalized rows.
- Seed `scope_library.default_materials_cost` (empty on all 19 today).

### Phase 2 — Estimating (replaces Fillout calculator)
- Mobile-friendly estimate builder: pick scopes → defaults prefill hours/materials/dump count → adjust → live price preview.
- Pricing engine in TypeScript with the corrected chain. **Resolve before building:** whether the 3% CC fee is a cost line or pass-through (today it makes a 25% target report as 27.25%), and whether `Dump Fee Buffer` enters price or is informational.
- Estimate versioning + accept/decline. Path B = estimate recorded, not sent.
- Push headline numbers + estimate link to the GHL opportunity.

### Phase 3 — Scheduling
- Job scheduling UI → Google Calendar (main + per-crew), reusing the working service-account JWT logic in `supabase/functions/airtable-job-scheduled/index.ts:164` (`getGoogleAccessToken`).
- Crew assignment (deadline 4pm day before) with an explicit *scheduled-but-unassigned* state.
- Night-before Slack message to the crew channel.
- **Create the BILL job code** at scheduling time so expenses can be coded from day one.

### Phase 4 — Field capture (the biggest unlock)
- **Crew clock-in PWA.** Foreman opens it; today's assigned job is already there — nothing to create, nothing to search. Clock whole crew in/out. Offline-tolerant. Optional per-scope tagging.
- **Three foreman checklists** (Job Started / In Progress / Completed) replacing Fillout, with photo upload → Slack crew channel, preserving current behavior.
- Dump load count captured on Job Completed (largest variable cost after labor).
- **Push approved hours to Gusto** via `POST /v1/companies/{company_uuid}/time_tracking/time_sheets` for payroll.

### Phase 5 — Expenses
- BILL Spend & Expense: create `Lost Boys Job ID` custom field (`CUSTOM_SELECTOR`, `allowCustomValues: true`); job codes auto-created in Phase 3.
- Webhook subscription → ingest transactions. Rules already specified in `INTEGRATION_DESIGN.md`: filter to `transactionType = CLEAR` only (avoid double-count with `AUTHORIZATION`), skip split parents, refunds as negative rows, untagged → review queue.
- Untagged-expense review UI.

### Phase 6 — Invoicing
- Direct Stripe draft invoice on job completion. Port the proven two-step rendering from `supabase/functions/airtable-job-completed/index.ts:337` — `POST /products` then `POST /invoiceitems` with `price_data[product]`. **Never** `price_data[product_data]`; Stripe rejects it.
- Line items generated from job scopes + change orders; review/edit screen for Dane.
- Surface invoice link on the GHL opportunity.
- **Build `stripe-webhook`** (never built): `invoice.sent` → Sent, `invoice.paid` → Paid, capturing real payment dates.
- **Go-live gate:** `STRIPE_SECRET_KEY` is currently a *test* key. Confirm the Lost Boys live account (the Stripe MCP in session is CTA Integrity's) before real invoicing.

### Phase 7 — Profitability
- Variance engine in TypeScript: labor hours/cost (efficiency + rate), materials, dump, revenue, profit — always vs. the accepted estimate version.
- **Job report page** — the link surfaced in GHL. Estimate vs actual, line items, time entries, expenses, change orders.
- Sync headline numbers to GHL opportunity custom fields (19 already exist; mapping in `ghl_field_mapping.md`).
- Margin alerts to Slack.

### Phase 8 — Feedback loop
- Aggregate `measured` per-scope actuals into proposed `scope_library` defaults.
- **Human review queue** — proposals surface with sample size and spread; nothing auto-writes. Accepted changes write a new `scope_library_versions` row so historical estimates stay reproducible.
- Rules to set with Matt: minimum sample size, median vs trimmed mean, and Path B inclusion.
- Quarterly labor/overhead rate review against real payroll (guardrail: true all-in is $27–29/hr vs the $26 standard).

### Phase 9 — Reporting
- Dashboard: job profitability, estimate accuracy trend by scope, crew productivity, margin by client type and job type.
- Reconcile the two conflicting margin targets (25% engine target vs 40–60% company benchmark — different denominators, never reconciled).

---

## Critical files

**Reuse:**
- `supabase/functions/airtable-job-scheduled/index.ts` — Google Calendar service-account JWT signing (working, verified)
- `supabase/functions/airtable-job-completed/index.ts` — Stripe product+invoiceitem rendering (working, verified)
- `ghl_field_mapping.md` — 19 GHL custom field IDs
- `INTEGRATION_DESIGN.md` — BILL edge-case rules

**Retire after migration:** `setup_airtable*.js`, `audit_schema.js`, `airtable-automations/`, `receive-airtable-webhook`, `push-to-airtable`.

---

## Verification

- **Pricing engine:** unit tests on the formula chain, including the CC-fee and dump-buffer decisions. Recompute the 296 historical estimates and compare against stored values.
- **Time → payroll:** clock a test crew, verify `time_entries` cost math against real pay rates, push to Gusto demo (`api.gusto-demo.com`), confirm the timesheet lands.
- **Expenses:** swipe a real BILL card coded to a test job; confirm webhook → `expenses` row, correct job, `CLEAR` only.
- **Invoicing:** end-to-end on a test job in Stripe test mode — draft → review → send → pay → confirm `invoice.paid` advances state and stamps the payment date.
- **Full loop:** run one real job end to end — estimate → schedule → clock in → expenses → complete → invoice → paid — then confirm the job report shows a correct, non-zero variance. **This has never once happened in this system.**
- **Migration:** row-count reconciliation per table; spot-check 10 clients and 10 legacy jobs.

---

## Revised phases (2026-07-31) — historical reference

Two tracks. **Track B is configuration only and runs in parallel** — it does not compete for build
capacity. Rationale and evidence for every item: `DISCOVERY_2026-07-31.md`.

### Phase A — The job record (the keystone) ⭐ START HERE
Nothing downstream works without it, and it makes automation **already built and paid for** finally
fire. The recurring theme of discovery: working automation exists (Calendar creation, Stripe invoice
rendering, client sync) but receives no traffic because no job record exists early enough to
trigger it.
- Postgres `jobs` with `JOB-XXXX` and a **standardised job name format**. Matt: standardising the
  job name "would be very important" — crews currently cannot tell which job is theirs, which is a
  direct cause of missing time attribution.
- Created at estimate acceptance / scheduling; propagates one key to Google Calendar, Slack, BILL,
  Gusto, Stripe, GHL. Today `job_events.job_id` holds record IDs while `jobs.airtable_job_id` holds
  `JOB-1005` — nothing joins.
- Reuse `airtable-job-scheduled/index.ts:164` (`getGoogleAccessToken`) — proven and verified.
- Finish the Slack crew notification (`SLACK_PLACEHOLDER`; secrets already provisioned). Today the
  night-before message is typed by hand.

### Phase B — Estimate builder (kill the rekeying)
- Reproduce today's math **exactly**: markup (not margin divisor), CC fee **3.5%**, dump **$300/load
  as a pricing rate**, labor `$26 × hrs` or `$26 × emp × 8 × days`, overhead `$23 ×` same basis.
- Per-job markup override, default 25%, floor 15%.
- **Push the estimate into GHL with line items** — removes the rekeying Dane independently named as
  a huge friction point on 2026-07-31. Nearly everything is retyped today, daily.
- **Source line-item names from `Scope Library`.** Free-text names are why scope-mix data does not
  exist ("Interior Demolition" 114 vs. "Interior Demo" 30; "Commerical Demo" typo).
- Report *true margin* alongside the markup. Capture guideline price vs. quoted price — the discount
  by estimator and client type is data that does not exist today.

### Phase C — Expenses + dump counts (BILL)
- BILL `Lost Boys Job ID` custom field (`CUSTOM_SELECTOR`, `allowCustomValues: true`); codes created
  in Phase A. Webhook → `expenses`. Filter `transactionType = CLEAR` only, skip split parents,
  refunds negative, untagged → review queue (rules in `INTEGRATION_DESIGN.md`).
- **One transaction = one dump load (confirmed)** — this single integration delivers dump *cost* and
  dump *count* together. No foreman form change needed.
- **Make Job Name required** on job-cost budgets. Currently 35.5% fill; Matt confirms coding gets
  skipped even when a code exists, so availability alone will not fix it.
- Split hauling services (Blue Collar, Chew It Up, Local Dumpster, Intermountain Dumpsters) out of
  `Dump Fees` — *pending Dane's confirmation of what those vendors do.*

### Phase D — Time tracking ✅ DECIDED 2026-08-18, split D1/D2
**Gusto has no project-creation API** — `POST /time_tracking/time_sheets` requires a pre-existing
`job_uuid`. Crews already clock in reliably; the failure is that the project must exist and cannot
be created programmatically. **Resolved 2026-08-18** (see the amendment above for the verbatim
decision): **Phase D1 (unblocked)** — canonical job-time schema, manual/CSV import, foreman
approval, Dane override, labor-cost attribution, audit history, provider-neutral adapter contract
(v2 Task 13). **Phase D2 (deferred)** — vendor evaluation and production connector against that
contract; Gusto add-on question parked until then.

### Phase E — Invoicing
- Direct Stripe draft on completion; port the proven two-step rendering from
  `airtable-job-completed/index.ts:337` — `POST /products` then `POST /invoiceitems` with
  `price_data[product]`. **Never** `price_data[product_data]`.
- Build `stripe-webhook` (never built): `invoice.sent` → Sent, `invoice.paid` → Paid.
- Stripe native auto-reminders (config) + weekly Slack AR digest. **$61,150 currently sits overdue
  across 18 invoices**; Matt personally chases AR; contractors run net 30, large commercial net 60.
- **Synder → QBO.** Priority raised: invoice-level detail never reaches QuickBooks today, so books
  are reconciled from bank activity and there is no job- or client-level revenue in the ledger.
- **Go-live gate:** `STRIPE_SECRET_KEY` is a *test* key. Confirm the Lost Boys live account.
- **2026-08-18:** this phase's Stripe scope is absorbed by v2 Task 15 (Stripe + Synder→QBO
  reaffirmed; GHL never becomes invoice authority). Auto-reminders + AR digest deferred, not
  dropped — owner Matt; activate once `stripe-webhook` is live with real invoices (v2 Phase 5 gate).

### Phase F — Profitability
- Variance vs. the accepted estimate: labor (efficiency + rate, using real `users.hourly_rate`),
  dump loads, materials, revenue, profit.
- **Job report page surfaced on the GHL opportunity.**
- Change-order capture — ~35% of jobs, typically thousands of dollars. Leakage is low (<10%), so
  this is *attribution*, not revenue recovery: an untracked $3k change order makes estimate-vs-actual
  meaningless on that job.
- Callbacks table — rework hours hit job profitability.

### Phase G — Feedback loop & reporting
- Per-scope calibration from `measured` actuals; human review queue; versioned `scope_library`.
- **`default_materials_cost` is seeded here, from actuals** — not during migration (see below).
- **Dump variance must be two separate numbers:** load-count variance (feeds calibration, never
  touches price) and dump-cost variance (feeds margin reporting). Because the pad absorbs load-count
  error, nobody ever *feels* a bad estimate — so the signal must be measured deliberately.

### Track B — Lead intake (config only, parallel, start now)
Confirmed the biggest business pain. No system tracks leads — "it's all done by memory" — and no
record exists until an estimate does, which is also why there is no win-rate or turnaround data.
- **Grasshopper already handles voice *and* SMS**, is the publicly listed number, and routes to
  Jackson's phone (~6 months). **A port may be unnecessary** — decide: route Grasshopper into GHL,
  or port it.
- Inbound contact → auto-create opportunity at Stage 1. Stale-lead alarm at 24h.
- Website form currently → Slack via **Zapier**. **Live dependency — do not retire Zapier blindly.**
- **Denial reason and scope mix** are the only two metrics Matt named as decision-changing.
  **One tap, or it will not happen.**

---

## Backlog — captured, not scheduled

Raised by Dane on 2026-07-31. **None of these are in the A–G critical path and none should be
started now.** They are recorded here so the schema decisions they depend on get made early —
each one is cheap to accommodate in the initial Postgres design and expensive to retrofit, in the
same way `callbacks` was.

### BL-1 — Equipment maintenance tracking
Track service and repair against each piece of equipment (trucks, trailers, skid steers, small
machines) rather than letting it disappear into card spend.

- **Why it's backlogged, not dropped:** equipment repair already flows through BILL card spend
  (~$572k/yr total) with no equipment dimension, so nobody can see cost-per-machine, spot a unit
  that is failing, or plan replacement. It is a reporting gap, not an operational failure.
- **Schema hook to reserve now:** an `equipment` table (unit, class, acquisition date/cost,
  assigned crew) and an optional `expenses.equipment_id`. Adding the column later means recoding
  historical transactions by hand.
- **Capture surface:** the foreman completion checklist rebuilt in Phase A/D is the only field
  form with a reliable habit behind it. Hour meters, damage reports, and "this unit needs service"
  belong there — one tap — not in a separate app.
- **Depends on:** Phase C (BILL expense ingestion) for the cost side.
- **Open questions:** is there an existing equipment list anywhere, and who owns the maintenance
  schedule today? Assume neither exists until confirmed.

### BL-2 — Tool inventory
Know what tools exist, which crew has them, and what is being lost or replaced.

- **Why it's backlogged:** tool attrition is a real recurring cost buried in card spend, and it is
  also a crew-accountability signal — which makes it a natural input to BL-3.
- **Schema hook to reserve now:** `tools` (or a `class = 'tool'` partition of `equipment`) plus a
  `tool_assignments` ledger keyed to `crew_id`. Assignment is per-crew, not per-employee — crews
  are the unit that already exists everywhere else in this system.
- **Capture surface:** same as BL-1 — the foreman checklists, at job start and job completion.
  A separate check-in/check-out app will not get used; the checklists already do.
- **Design constraint:** anything requiring a foreman to enumerate a full tool list per job will
  fail. Scope this to exceptions only — what left, what came back short, what broke.
- **Depends on:** nothing hard. Could be built any time after Phase A, at low cost.

### BL-3 — Crew-level P&L and foreman incentive comp
Run each crew as a business unit: allocate the foreman's cost to their crew, produce a per-crew
P&L visible in near-real-time, and bonus foremen on their crew's financial performance.

- **Why Dane wants it:** it converts profitability from a back-office number into something the
  four foremen (Nick, Alex, Brady, Cade) can see and act on daily.
- **This is mostly free once Phase F lands.** Crew is already a first-class dimension throughout
  the system — `crews`, per-crew Google Calendars, per-crew Slack channels, `Crew 1–4` on the job
  record. Phase F computes job-level revenue, labor, dump, and materials variance; a per-crew P&L
  is that same data grouped by `jobs.crew_id`. The *reporting* is a small increment.
- **What is genuinely new work:** allocating costs that are not job-level — foreman salary,
  truck/equipment cost (BL-1), tool replacement (BL-2), and an overhead share. The allocation
  basis has to be decided deliberately (per productive hour, per job, per revenue dollar) because
  it determines who looks profitable.
- **Depends on:** Phase D (time tracking — without per-crew hours there is no labor actual, and
  therefore no crew P&L) and Phase F (variance engine). **Phase D is currently blocking**, so
  BL-3 cannot start regardless of priority.

> ⚠️ **Do not bonus on absolute crew margin.** The discovery finding in
> `DISCOVERY_2026-07-31.md` §7 makes this a live hazard: a dump-fee pad (~+$221k/yr) is financing
> a labor estimating shortfall (~−$246k/yr). Crew margin therefore moves with **how a job was
> priced** — dump-heavy jobs carry the pad, labor-heavy jobs carry the shortfall — far more than
> with how well the crew ran it. Bonusing on absolute margin would pay foremen for the estimator's
> mix, and would give them an incentive to prefer dump-heavy work.
>
> The defensible basis is **variance against the accepted estimate** — hours vs. estimated hours,
> loads vs. estimated loads — which is what the crew actually controls, plus a quality gate
> (callbacks, rework hours). Confirm the pricing distortion is corrected or explicitly neutralised
> in the allocation before any dollar is attached to these numbers.

### BL-4 — Crew Slack notification message format (Matt, 2026-08-14)

The schedule-leg crew Slack message (`ghl-job-webhook`) should be reformatted to:

```
Client Name
Business Name (if applicable)
Client Phone Number

Job Start Date
Job Start Time
Job Address

Job Scope description
```

- **When:** at the **end of Phase B** (Matt's explicit call, 2026-08-14) — Phase B's estimate
  line items are what make a real "Job Scope description" available to the message, and the
  client phone/business fields may ride along on the estimate→job promotion path.
- **Scope:** the `ghl-job-webhook` schedule-leg Slack post; review `crew-night-before`'s digest
  for consistency at the same time. Note the current job record has no `client_phone`,
  `business_name`, `start_time`, or scope-description fields — populating them is part of the
  work, not just formatting.

**BL-4 was built and shipped 2026-08-17.** See `BUILD_LOG.md` for that entry.

### BL-5 — Strip pricing from crew Google Calendar events (Matt, 2026-08-17)

**Backlogged by Matt during the BL-4 build.** Decided but deliberately not built in that session.

BL-4 established a hard rule that **no pricing may reach a crew channel** — no total bid, quoted
price, markup %, true margin %, hours, or dump counts. The crew Slack message honours it by
construction. The crew **Google Calendar** does not: `buildCalendarDescription`
(`ghl-job-webhook/handlers.ts`) emits an `Estimate: $X` line, and that same event body is posted to
`GOOGLE_CALENDAR_CREW1`–`CREW4` as well as the main calendar. So the rule BL-4 wrote down is
violated one channel over, by code that predates it.

- **Decision already made:** strip the estimate value from **crew** calendar events only; keep it on
  the **main** calendar, which Dane and Jackson use. Do not strip it from both — Dane may be relying
  on the at-a-glance number.
- **The actual work:** today one `eventBody` is built once and posted to both targets via
  `Promise.allSettled`. This needs two descriptions — a main one that keeps the estimate line and a
  crew one that omits it — without disturbing the per-target event-ID idempotency, which was
  hard-won across two Phase A fix rounds.
- **Why it's backlogged, not dropped:** it is a pre-existing behaviour, not a BL-4 regression, and
  the calendar leg is the most idempotency-sensitive code in the function. It deserves its own
  session rather than being tacked onto a build that was already mid-flight.
- **⚠️ Until it lands, the inconsistency is KNOWN AND DELIBERATE.** Crew Slack carries no money;
  crew calendars do. Do not "fix" either side blind, and do not treat the calendar line as evidence
  that the Slack rule is negotiable.
- **Depends on:** nothing. Can be picked up any time.

**BL-5 was built and shipped 2026-08-20** (`ghl-job-webhook` v19, live-probed on JOB-1104: main
event carried `Estimate: $4,200.00`, crew event carried none — Matt eyeballed both). The
crew-channel no-pricing rule now holds on Slack AND crew calendars. One residual, consciously
accepted: the legacy `airtable-job-scheduled` (Airtable-era path, retirement-bound) still emits
`Estimated Revenue` to crew calendars — flagged in the BL-5 plan's Global Constraints as a
decision, not an oversight. See `BUILD_LOG.md`.

### BL-6 — Close the `airtable-client-sync` data-loss item (Matt, 2026-08-17)

**Backlogged by Matt during the BL-4 build.** The *code* fix shipped 2026-08-17 (v27): the repaired
`POST /contacts/search`, an `updateGhlContact` call on the duplicate-400 path, and a guard that
stopped blank names erasing GHL contact names. **But the data-loss item is NOT closed**, and the
reason is not in the code at all.

The Airtable automation that invokes this function (`wflSSK2Twr9Tqwgpq`, base `apptzp0IclCaAtOk2`)
triggers on **`recordCreated` only**. There is no `recordUpdated` automation on the Clients table.
So the function is never invoked when someone edits a client, and no code change to it can alter
that. All 1045 Clients rows already carry a GHL Contact ID, so the two branches the fix repaired now
only ever run for brand-new rows.

- **⚠️ The hard part is an echo loop, not the trigger.** `ghl-contact-sync` writes to Airtable →
  `recordCreated` → `airtable-client-sync` → PUT to GHL → GHL workflow → `ghl-contact-sync` → … It
  terminates **only** because the Airtable trigger is create-only. Daily traffic fits this exactly
  (`ghl_to_airtable` runs ~2–3× `airtable_to_ghl`). Adding `recordUpdated` without a guard creates a
  live infinite sync loop on a daily-traffic integration.
- **What the work actually is:** an echo guard first — compare incoming values against
  `client_sync_state`, or skip when the payload matches what was last synced within N seconds — and
  only then add the `recordUpdated` trigger with `watchFields` limited to firstName, lastName, email,
  phone, companyName, clientType.
- **Verification note:** the repaired search leg cannot be verified from `sync_log` alone. Read the
  edge-function console logs for `[ghl] contact search FAILED`. The
  `20260817140000_widen_sync_log_match_method` migration added `'email_duplicate'` specifically so a
  search-match and a duplicate-fallback stay distinguishable, but a *failing* search still needs the
  logs. Also unconfirmed: whether the Supabase `GHL_API_KEY` is the same token/scopes the web app's
  live-verified search was proven against.
- **Depends on:** nothing. Blocked only on designing the echo guard deliberately.

### BL-7 — Decide `handle_new_auth_user()`'s fate (Matt, 2026-08-17)

**✅ RESOLVED AND IMPLEMENTED 2026-08-18** — v2 Task 0B shipped and applied to production:
`handle_new_auth_user()` is search_path-pinned and rewritten to insert into the new isolated
`workforce_profiles` table (pending/inactive; owner promotion deferred to v2 Task 8's launch
runbook). The open-decision framing below is provenance. **One sub-question outlived BL-7 and is
re-homed to Phase D / v2 Task 8 design:** whether to re-grant `get_my_role()`/`get_my_crew_id()` to
`authenticated` (with `pg_temp` pinned) or replace the 7 legacy policies that call them — the
migration header's "stays open, tracked under BL-7" means THIS item, now tracked there.

**Backlogged by Matt during the BL-4 build.** Inert today; needs a decision before Phase D.

The 2026-08-17 hardening pass pinned `search_path` on every legacy `SECURITY DEFINER` function
**except this one**, deliberately. GoTrue connects as `supabase_auth_admin`, whose `search_path` is
`auth`, so the function's unqualified `INSERT INTO users` resolves to **`auth.users`**, collides with
the row that just landed, and is swallowed by `ON CONFLICT DO NOTHING`. It has **always** been a
silent no-op. Live proof: `auth.users` has 1 row, `public.users` has 0 — that, not "the clock-in
schema was never used", is why `public.users` is empty.

- **The decision:** pin it (making it actually insert into `public.users`), or leave it inert, or
  drop the trigger. Pinning is a **behaviour change**, not hardening: the next auth user created
  would gain a `public.users` row with `role='employee'`, which activates the live
  `get_my_role()`-based RLS policies. That is why it was not done as a side effect of a security pass.
- **Related, and the reason this matters before Phase D:** `get_my_role()`/`get_my_crew_id()` are
  load-bearing in **7 live RLS policies** on `users`, `crews` and `time_entries` — contradicting
  CLAUDE.md's "RLS enabled, no policies by design" for those three tables. The hardening pass revoked
  EXECUTE from `anon`/`authenticated`, which turns "0 rows" into "permission denied" for those roles.
  Correct while there is no login, but **Phase D clock-in is specced against `time_entries`** and must
  either re-grant EXECUTE to `authenticated` (with `pg_temp` pinned) or replace those policies.
  ⚠️ **CORRECTED 2026-08-18 (v2 Task 0A branch-fidelity probe):** the "7 live RLS policies" figure
  above was incomplete, not wrong — it counted only the `get_my_role()`/`get_my_crew_id()` policies.
  The three tables actually carry **12 policies total**: those 7 (broken for `anon`/`authenticated`
  since the 2026-08-17 revoke) plus **5 plain `auth.uid()`-based policies that still function**
  (`users_select_own`; `employees_insert_own`/`employees_select_own`/`employees_update_own_open`;
  `authenticated_select_crews`). Task 0B does not touch any of the 12.
- **Depends on:** nothing. Should be settled as part of Phase D's design, not before.

### BL-8 — Deferred Phase 1 gate validation items (Matt, 2026-08-25, Session 10)

**Matt's decision at the Task 7 gate: these four items — previously hard preconditions on the
Phase 1 gate — move to the backlog, and the gate proceeds without them.** This amends ratified
decision 1's precondition clause ("Matt's phone smoke + one real estimate through the builder").
Slack testing stays confined to #ops-test: the Step 2 E2E runs with
`SLACK_TEST_CHANNEL_OVERRIDE=#ops-test` set for the probe window (Session 8/9 precedent), unset
at close.

- **Invite the Slack bot to the Crew 1–4 channels** (Matt-only — the in-session Slack MCP is CTA
  Integrity's workspace, not Lost Boys). ⚠️ **Consequence until done:** every REAL scheduled
  job's `job.scheduled` event fails its crew-Slack leg with `not_in_channel`, retries ~2 h, and
  dead-letters with a `job_alerts` row — loud, not silent; the calendar legs are idempotent and
  unaffected and the GHL stage move is a separate event, but crews get NO Slack notification.
  `crew-night-before` degrades quietly (sync_log error, no stamp, retries nightly, alerts
  nobody). Real crew-channel delivery has never been proven (one Crew 1 post, 2026-08-13).
- **Phone smoke + one real estimate through the builder** (first real is ≥1429 as of Session 10;
  Step 2's E2E burns TEST numbers above that).
- **Authenticated JOB-1104 re-drag + re-cancel** (the v20 live-fire check; the
  `app_is_schedule_authority` compat check already got its production proof unprompted during
  the 5A probe).
- **Calendar eyeballs:** confirm 2026-12-15/16 (5A probe) and 2026-12-28/29 (5B teardown) are
  clean of test events.

**Sequencing:** BL-1 and BL-2 are independent and could be picked up opportunistically after
Phase A. BL-3 should not be attempted before Phase F, and paying against it should not happen
until Phase G has enough `measured` history to make the variance numbers trustworthy. BL-4 shipped
2026-08-17. BL-5 shipped 2026-08-20. BL-6 has a design draft awaiting Matt's review
(`docs/superpowers/plans/2026-08-18-bl6-echo-guard-design-DRAFT.md`) — the echo loop it guards
against is now live-proven, not hypothetical. BL-7 shipped 2026-08-18 (v2 Task 0B; see above).

---

## The one open decision — Phase D ✅ RESOLVED 2026-08-18

**Resolved as the D1/D2 split** (see the 2026-08-18 amendment for the verbatim decision):
manual/import-first with a provider-neutral adapter contract now; vendor evaluation deferred to
D2, with ClockShark, busybusy, a custom application, and others judged against the same contract.
The four options below are kept for provenance.

1. **Foreman confirms crew + hours on the existing Job Completed form.** Near-zero build, no new
   app, no subscription, no habit change. Job-level hours × real pay rates, cross-checked against
   Gusto's clocked payroll totals — automating the manual reconciliation that "was extremely
   valuable" before the VA left. *Buys most of the value; real data can later prove whether the rest
   is worth paying for.*
2. **ClockShark** — API auto-creates jobs at scheduling and syncs to Gusto for payroll.
   Budget approved, but realistically $180–250/mo at ~20–22 seats. Risks a clock-in habit that
   currently works.
3. **Build our own clock-in PWA** — largest build; payroll path unresolved because the Gusto
   timesheet endpoint also requires a pre-existing `job_uuid`.
4. **Standardise Gusto project names + assign an owner** — zero build, but re-creates exactly the
   human dependency that already failed once.

## Open decisions — status as of 2026-07-31

| # | Decision | Status |
|---|---|---|
| 1 | Credit card fee | ✅ **Resolved** — 3.5%, booked as a cost line. Hold prices constant. The Airtable `Pricing Variables` row at 3% is stale and read by nothing. |
| 2 | Dump Fee Buffer | ✅ **Resolved** — $300/load is a **pricing rate**, not a cost. Priced in as-is; real per-load cost tracked separately from BILL. The field never existed in the base. |
| 3 | Deposit policy | ⚪ Open, now decidable — 39 jobs over $5,000 = **21% of jobs but 57% of revenue.** A $5k threshold would be well-targeted. |
| 4 | Scope calibration rules | ⚪ Open — proposed defaults: min 5 `measured` jobs; median until n≥8 then trimmed mean; exclude Path B initially. Phase G. |
| 5 | Gusto add-on | ⚪ Parked until Phase D2 vendor evaluation (2026-08-18). |
| 6 | **Phase D — time tracking** | ✅ **Resolved 2026-08-18** — D1/D2 split (see amendment above) |
| 7 | Lead intake — Grasshopper vs. port into GHL | ⚪ Open (Track B) |

---

## Carried over from OPS_ROADMAP.md — unreconciled

`OPS_ROADMAP.md` (2026-07-15) is superseded by this plan, but it locked decisions that this plan
never addressed. They are recorded here so that retiring that document does not discard them.
None are yet reflected in the phases above.

**Direct conflicts — this plan currently wins by default, but the call was never explicitly revisited:**

| Topic | OPS_ROADMAP (2026-07-15) | This plan |
|---|---|---|
| Crew time tracking | ClockShark, ~$100–170/mo, budget approved | Build clock-in in-house (Phase 4), push timesheets to Gusto |
| Source of truth | Airtable-centric | Supabase Postgres; Airtable retired |
| Expenses | Weekly Divvy CSV import + BILL API spike | BILL Spend & Expense v3 webhooks (Phase 5) |

Note the ClockShark conflict interacts with open decision 5 above — if ClockShark is reinstated,
the Gusto add-on question changes shape.

**Decisions with no counterpart anywhere in this plan.** These are unowned by any phase:

- **QuickBooks Online is the books.** Invoices and payments must land in QBO, via Synder
  (~$20–50/mo, Stripe→QBO). This plan's Phase 6 stops at Stripe and never reaches bookkeeping.
- **Port the business number into GHL**, with A2P 10DLC registration. Front-of-funnel lead
  capture — leads currently live in Dane and Jackson's phones and get lost, which the 2026-07-15
  session identified as the single biggest pain. No phase here covers lead intake at all.
- **Client sign-off at completion** — non-blocking, fires simultaneously with the invoice.
- **Callback tracking** — a callbacks record, as one of the four quality signals (with
  before/after photos, the foreman completion checklist gating Status=Completed, and sign-off).
- **Invoice reminders** — use Stripe native auto-reminders; the `invoice_reminders` table stays
  dormant. AR visibility and collections were a named pain; Phase 6 does not mention them.

**Action:** fold each of these into a phase, or record an explicit decision to drop it. Until
then this section is the only record that they were ever decided.

### Status after discovery, 2026-07-31

| Item | Resolution |
|---|---|
| **QuickBooks Online via Synder** | ✅ **Keep — priority raised.** QBO exists but invoice-level detail never reaches it; books are reconciled from bank activity. Folded into **Phase E**. |
| **Port the number into GHL / A2P** | ⚪ **Reshaped.** A **Grasshopper** number already exists (~6 months, publicly listed, voice *and* SMS, routes to Jackson). A port may be unnecessary. Now owned by **Track B**. |
| **Client sign-off at completion** | ⚪ Still wanted (Matt). A client-approval checkbox already exists on the Job Completed form. Answer was ambiguous — **needs clarification.** Folded into Phase A/E. |
| **Callback tracking** | ✅ **Keep.** Not tracked today; happens often enough to matter to job profitability. Folded into **Phase F**, and a `callbacks` table must be in the initial schema — cheap now, expensive to retrofit. |
| **Stripe native invoice reminders** | ✅ **Keep, plus AR digest.** $61,150 currently overdue across 18 invoices. Folded into **Phase E**. |
| **ClockShark vs. in-house clock-in** | ✅ **Resolved 2026-08-18** — Phase D1/D2 split. Neither is chosen up front: D1 ships manual/CSV-first behind a provider-neutral adapter contract; ClockShark (and busybusy, a custom app, others) are evaluated against that contract in D2. |
| **Airtable-centric source of truth** | ✅ Superseded — Postgres, unchanged. |
| **Weekly Divvy CSV import** | ✅ Superseded — BILL v3 webhooks (Phase C), unchanged. |

**Lead intake, which no phase covered, is now Track B.** Confirmed as the biggest business pain:
no system tracks leads, and no record exists until an estimate does.

## Risks

> **Historical.** These July 2026 risks use the retired 0–9 phase numbering. Use the readiness
> checklist and dependencies above for current risks.

- **Scope.** This is a genuine application build, not an integration. Phases 0–4 are the critical path; 5–9 deliver compounding value but the system is not useful until Phase 4 lands.
- **Field adoption.** The loop's accuracy is capped by whether foremen clock in and code expenses. Mitigated by pre-populating the job, but it is behavior change for Nick and Alex.
- **Estimate discipline.** Every job needs a recorded estimate. Matt confirms one is always created internally — the system must make recording it the path of least resistance.
- **Parallel running.** Airtable/Fillout must keep working until each phase replaces them. No big-bang cutover.
