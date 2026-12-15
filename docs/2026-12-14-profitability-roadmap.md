# Lost Boys Demolition

## 30-day profitability and second brain roadmap

**December 14, 2026 – January 12, 2027** (historical planning window, not a live work direction)

## Direction

Matt confirmed on December 14 that one Lost Boys application, growing from the estimate builder, is the primary place to run jobs. The top priority is reliable gross margin and profitability by job, by crew and for the whole company. The business uses those results to make estimates more reliable and field work more efficient. Reporting keeps the accepted bid baseline, approved changes and actuals apart, and evidence comes before conclusions. This direction defines no margin, changes no price or rate and moves no quoted price.

Current staff work carries on outside the pilot and never waits for it. Gusto holds time and payroll. In the later handoff staff create each job's Gusto project by hand and a person checks attribution and the payroll tie-out, and nothing imports from Gusto automatically. Coast holds expenses, Google Calendar holds the crew schedule, and GHL invoices through Stripe, with checks recorded separately. Itemized GHL estimate documents stay the quote route in principle. The current app push to GHL carries internal economics and stays held. A manual customer-safe quote in GHL is the recommendation for the later handoff, Matt's final channel choice is pending, and no send or push is authorized. Crew Calendar and Slack stay private and carry approved operational details only. Fillout and Airtable run in parallel. Supabase holds job figures, Obsidian holds field knowledge and GitHub holds code, calculation rules and tests. Custom customer proposals and replacement billing are not part of this direction, and each needs Matt’s separate approval.

The [pilot access plan](work/2026-12-14-pilot-access-plan.md) is the single source for the pilot's access rules, gates, held operations and sequence, and this roadmap does not restate it. Release 1 restricts the app to Matt, Dane and Jackson. It ends after access is verified and one separately authorized, fresh, unscheduled bid is built once as a local app estimate, with explicit draft saves, and once in Fillout. Jackson's comparison of the two is required. Release 1 includes no automatic adoption or rekey, customer quote, presentation, acceptance, actuals, payroll, alert, agent or external action. Everything after it, from customer quote through payroll reconciliation, is a later handoff (G9) that needs its own design, review and approval from Matt. In this roadmap the daily view release is a later phase and is not release 1.

Matt, Dane and Jackson are equals. Each has full financial visibility including payroll dollars and margins, may enter and correct actual costs and revenue, and any one of them may sign off labor reconciliation, all once those functions are enabled. These are rights and not present capability, because the plan holds each such function until a gate opens it. Matt administers accounts outside the app, and no agent has any access or authority.

As of December 14, Matt accepted the plan at G1, including a read-only completion route for a lost estimate-creation confirmation, never a draft save. The route applies only after the original G8 authorization has ended. A repeat G7 must then reconcile and prove exactly one committed estimate against that original authorization, and a separately authorized, completion-only G8 permits just the readback and Jackson's required Fillout comparison, with zero writes ([plan section 13](work/2026-12-14-pilot-access-plan.md#13-pilot-sequence), step 4). A same-bid restart when nothing survives stays deferred. Two independent design reviews passed and implementation has not started. D0 delivered [19 sample screens in Paper](https://app.paper.design/file/01M9VVGWPVW4TG4RG7VJY3Q91B), 11 for the pilot and 5 and 3 for later concepts, and Matt's feedback and approval come next. The G2 identity inventory is separate and not yet approved. G3 needs Matt's UX/UI approval and, separately, his explicit local build go. The December 14 production access check failed, and no cost count was queried. Later migration, enrollment, rollout, verification for all three people and live approvals appear in the plan only.

Pilot totals cover pilot records only. A job, crew or company figure during the pilot describes the jobs entered in the pilot and says nothing about the whole company’s history. Formal margin definitions and publication of actual margin stay gated, as described under Decisions that control rollout. [Current state](work/current-state.md) holds the latest check results and open approvals.

## Which jobs need attention today?

Each morning, the owner should be able to see how much labor a job has consumed, whether the crew can finish inside the approved budget, and which figures still need checking. At closeout, the estimator should be able to use what happened on that job when pricing the next one.

After release 1, and only once the later handoff opens, run one real job through the app while testing each connection against manually checked figures. Expand to more jobs as each source reconciles. This hybrid approach updates the [original pilot sequence](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/BUILD_PLAN.md#L109-L135) and builds on the [December blueprint](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/docs/2026-12-08-second-brain-profitability-blueprint.md).

The dates below are historical planning targets set on December 14. They are not live work directions. Each row waits for its gates and for Matt's approvals, and a date that slips with its gate does not change the order. Only the first row belongs to release 1.

| Planning target | Milestone | Evidence to bring to review |
| --- | --- | --- |
| Dec 14–18 | Access and one fresh bid | Verified restricted access, one authorized local estimate and Jackson's Fillout comparison. The later handoff adds an accepted bid, job number and first coded shifts |
| Dec 19–23 | Daily view release | Budget used, projected finish and missing shifts |
| Dec 24–Jan 3 | Reconciliation | Verified shifts, posted charges and a closeout or replay |
| Jan 4–8 | Wider trial | Second job or crew and a tested import or documented blocker |
| Jan 9–12 | Rollout decision | Reconciled totals, exceptions and the next bid test |

### Three outcomes to judge on day 30

**Daily profitability.** Compare actual and projected results for active and finished jobs. Filter by job, crew, company and date. Flag gaps beside the figures they affect.

**Better estimates and field efficiency.** Trace one closeout finding to a site-walk question, a documented bid decision or a field process step. Compare later results on similar jobs.

**A company second brain.** Keep field knowledge in Obsidian and job figures in Supabase. Test whether an AI brief can use both and cite the evidence after access and data quality checks pass.

## What the team starts with

As of December 14, the team still estimates through Fillout and Airtable. The owner maintains the crew schedule in Google Calendar, and official scheduling today is Dane or another person adding a job there. Employees use Gusto for time and payroll and can select a project once staff create it by hand, foremen use Coast, and GoHighLevel (GHL) handles invoicing through Stripe. The app’s [September handoff](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/NEXT_SESSION_PROMPT.md#L15-L56) recorded a deployed estimate builder and an outstanding GHL document check on test estimate 1431. Real-job adoption is the first milestone. The December 14 read-only checks of the live app, access, adoption counts and estimate 1431 are recorded in [current state](work/current-state.md).

### What the app can already do

The app saves estimate versions. [Scheduling an accepted estimate](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/supabase/migrations/20260819170000_schedule_estimate_rpc.sql#L616-L660) creates a job number, preserves the original budget and records the original dates. The dashboard can compare financial figures, accept manual entries and use a remaining-work estimate. These findings were read in source at revision 8c86d56, and Git shows no difference in `web/` and `supabase/` between that revision and local `main` at 9fe7e9b. An earlier session reported the deployed app as matching origin at 9af8a9e. [Current state](work/current-state.md) does not verify that, and this roadmap makes no claim about the current deployment. Live accounts still need verification. The scheduling path was exercised live only on August 2026 test jobs. No real job has used it, and no live scheduling or rescheduling was run on December 14.

**Gaps that affect the pilot.** The [labor calculation](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/web/src/lib/jobs/map.ts#L255-L279) uses edit time to judge freshness and treats missing hours as zero. Require hours for worked shifts. The app needs a way to record approved budget revisions and mark work started and finished. Calendar changes for active jobs and crew, company and date filters also need work. The last handoff recorded owner sign-in as disabled. The December 14 read-only production access check failed. Anonymous HEAD requests to the jobs and estimates list pages were accepted live. The privileged action gaps, including the estimator picker and the GHL actions, were found by source review, and no action was called live. No sign-in or mutation was tried and no cost count was queried. Details are in current state. Restrict access before sharing costs and keep real costs out of the app until access is verified.

### Proposed responsibilities

Release 1 needs only Jackson's estimating work, the app developer and Matt's approvals and account administration. The other duties apply once the later handoff opens, and nobody's current work depends on the pilot.

**Finance — Matt.** Check hours against the roster, match expenses and billing, and own the daily list of exceptions. Measure the time this takes. Matt also administers accounts outside the app.

**Operations — Dane.** Keep booking on the normal timeline, with Calendar and crew work as today. In the later handoff, maintain the expected finish in Calendar and confirm changes to staffing, workdays or site conditions when the projection needs attention.

**Estimating — Jackson.** Build the one fresh release 1 bid in the app and in Fillout and compare the two, which is required. Later, verify the accepted bid and use prior job lessons on the next relevant site walk.

**Field team.** In the later handoff, select the job at clock-in or when changing jobs. Foremen assign charges to the same number. Report total hours per job across all scopes.

**App developer.** Build the access change and the missing controls under the plan's gates and reviews, test each connection against manual records, and document how to correct or retry a failed import.

## How the systems share a job

This section describes the later handoff and not release 1. Scheduling an accepted bid creates a permanent job number. Make that number available to assigned workers and foremen the same day. Store each provider’s own identifier alongside it so reschedules, retries, split payments and corrections reach the right job.

For the pilot, the Gusto arrow in the diagram is a manual, checked handoff and not an automatic feed. A job that staff already booked by hand never also enters the app schedule.

```mermaid
flowchart TB
    A["Later handoff<br/>Schedule accepted bid"] --> B["Lost Boys app + Supabase<br/>JOB-XXXX and original budget"]
    T["Gusto<br/>Employee hours"] --> B
    C["Coast<br/>Job charges"] --> B
    S["Google Calendar<br/>Crew schedule"] --> B
    I["GoHighLevel + Stripe<br/>Billing and payments"] --> B
    B --> V["Daily dashboard<br/>Actuals and projection"]
    B --> R["AI brief<br/>Figures and source links"]
    O["Obsidian<br/>Job lessons and procedures"] -->|Job reference| B
    O --> R
```

### Start testing each connection on day one

These checks start on the first day of the later handoff and not before. Each live check needs Matt's authorization.

| Source | Test with a real record | Fallback during trial |
| --- | --- | --- |
| Gusto | Name who looks up or creates the job's project before the first clock-in (owner to be decided) so workers can select it. Check a coded shift and a correction before payday. Pre-payroll shifts, corrections and post-payroll project reports are unproven in this account. | Match timesheets to the roster. Confirm untagged hours with the foreman. |
| Coast | Make the job selectable for expenses. Trace a charge and a refund or correction. | Match the export by transaction ID. Review uncoded charges. |
| Calendar | Move an active job. Preserve its first finish date and recalculate planned shifts. | Copy the dated change and confirm staffing by exception. |
| GHL and Stripe | Connect invoice, partial payment and refund to one job without double counting. | Match both IDs manually. Record checks separately. |

Gusto’s [Project tracking report](https://support.gusto.com/article/202018885100000/gusto-project-tracking-for-admins) excludes hours awaiting payroll. Its dashboard shows tracked hours sooner. Test a dated, employee-level source before relying on daily imports. Mark labor dollars provisional until payroll reconciles.

GitHub holds integration code, calculation rules, agent instructions and tests. The app supplies both dashboard and brief with the same figures and last complete date. Obsidian notes link back to job records by job number.

## What the first release should show

This is the daily view release of a later phase and not the pilot access plan's release 1. Illustrative job. An approved addition increases the original 80-hour bid by 16 hours. At Tuesday’s close, the crew has logged 64 hours. Wednesday’s entries are overdue. The morning view should show the gap immediately.

> Hours complete through Tuesday. 64 of 80 original hours used (80%) and 64 of 96 approved hours used (67%). Wednesday’s 24 scheduled hours still need confirmation. Expected finish Friday.

### Once Wednesday’s shifts are confirmed

| Measure | Bid | Approved | To date | At finish¹ |
| --- | --- | --- | --- | --- |
| Labor hours | 80 | 96 | 88 | 104 |
| Budget used | — | — | 92% of 96 h | 108% of 96 h |
| Labor cost² | $3,200 | $3,840 | $3,520 | $4,160 |
| Other direct costs | $2,000 | $2,400 | $1,650 | $2,500 |
| Price or billing | $12,000 | $14,000 | $7,500 billed | $14,000 price |

*¹ Projection assumes one more shift. Of $850 in other costs still expected, $600 is committed. Collections total $4,000. ² Illustrative labor cost of $40 per hour, subject to payroll reconciliation.*

Wednesday used 24 hours (25% of the approved budget), leaving eight. Two people working eight hours on Friday would finish at 104 hours, eight over budget. At the example rate, labor runs $320 over plan. Other costs add $100. That leaves $7,340 of the price after direct costs, down $420 from the approved $7,760 before overhead and fees. The owner can now check whether Friday needs both workers or whether extra work needs approval.

### Rules behind the warning

**Count the shifts.** Check workers against each date’s roster. Flag missing or partial entries, record days off, and keep late corrections tied to the day worked. Pause a firm projection while a prior shift is missing.

**Forecast from remaining work.** Add confirmed hours to the sum of planned hours for each remaining worker and shift. Refresh when dates, staffing or workdays change. If the plan is unclear, ask operations. The [current fallback](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/web/src/lib/profitability/calculateJobHealth.ts#L286-L335) assumes unused budget covers the work.

**Act before the budget runs out.** Flag any projected excess over approved hours. A moved finish date changes the projection. Only documented approval changes the budget. Keep pending changes visible with their expected impact.

## How the 30 days unfold

After release 1, and once the later handoff opens, run the live job and test the software in parallel. The dates are historical planning targets and not live work directions, and each step waits for its gates and for Matt's approvals. Advance each connection when it reproduces the manual record, including a correction.

### Dec 14–18 — Establish the baseline

Release 1 follows the [pilot access plan](work/2026-12-14-pilot-access-plan.md). Restrict [financial page access](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/web/src/app/%28app%29/jobs/layout.tsx#L25-L38) to Matt, Dane and Jackson and test anonymous access before entering any real record. Once access is verified, one separately authorized, fresh, unscheduled bid is built once in the app, with explicit draft saves and one local estimate, and once in Fillout by Jackson. Compare total, person-hours and labor dollars. The comparison is required, Fillout is never adopted automatically and no price moves. The app records no customer quote, presentation, acceptance, booking, job number, actuals or payroll for this bid, and no agent or outside system is involved. Matt confirms the pilot bid at G8, and no bid is chosen yet. His feedback on the D0 screens comes next, and G3's local build go is separate. No real costs go into the app until access is verified. The [pilot bid checkpoint](work/scheduled-job-pilot.md#pilot-bid-checkpoint) keeps the bid fresh and bars importing an earlier estimate.

Estimate 1431 stays a separate carryover. Its document push returned a 422 and no GHL document exists. It is not the pilot bid, kickoff does not revive it, and any GHL push or retry stays held.

The later handoff needs its own design, dual review and Matt's go for each live effect. It uses a fresh, unbooked bid with the exact customer-accepted version, price and scope. Nobody imports an old quote or proceeds on an existing manual Calendar event, and a job already booked by hand leaves the app trial for good. Booking waits for one verified owner with exclusive scheduling responsibility from the grant through delivery and any recovery. The recommended trigger, not a decision to launch, is the existing app Schedule job step on a fresh, unscheduled accepted app estimate once access is cleared. Matt has said he is open to a deliberate scheduling trigger, such as a form or something that puts a job on the calendar or creates a record. That is openness only and authorizes no build or live action. Staff keep scheduling by Calendar event as today. A manually created Calendar event alone cannot meet the later acceptance test, which needs a permanent job number and a frozen baseline, so it is at most a historical manual booking and is not the pilot. The app path is mark as presented, record acceptance (a status change alone is not enough), then Schedule job, and it does not adopt an existing manual Calendar event. Retry-safe job creation covers the job number only, and resubmitting a manual ledger entry can duplicate a charge or hours. Real entries go in the restricted manual register once Matt designates it and the handoff reaches worked shifts. He has not yet identified its secure location or owner, so both are open. Naming them is needed before any actuals entry, not for release 1 or the earlier handoff steps, and real data waits. Staff scheduling and crew work carry on as today. Record the accepted version’s original hours, price, cost allowances, crew, start and finish, and formula and rate version as the baseline, and check them against the booking read back before anyone creates the job's Gusto project. Record the first shift against that baseline. The first outcome is one scheduled job tied to the exact accepted price as expected revenue, estimated labor person-hours and labor dollars, with shifts by date and worker attributed to that job and reconciled to Gusto payroll by hand. The blank [pilot worksheet](work/scheduled-job-pilot.md) is an optional reference for those later steps and is not executable now. Set the rule for travel and loading time. At kickoff, scope the inputs the job, crew and company views need and list each unanswered decision with an owner and date. Start the Obsidian vault and, once the handoff opens, test each connection.

**Acceptance test for release 1.** Access is verified for all three people, and a passing scope readback shows one authorized local estimate for the one fresh bid with Jackson's Fillout comparison.

**Acceptance test for the later handoff.** One job number connects the accepted bid, crew roster and first daily record. A retry creates no duplicate. Each unproven connection has a manual fallback.

### Dec 19–23 — Release the daily view

This phase follows the later handoff, so it needs a real job to watch. It is not release 1. Add start and completion controls. Update the [Calendar webhook](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/supabase/functions/google-calendar-webhook/handlers.ts#L314) and [database rule](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/supabase/migrations/20260824151000_calendar_inbound_rpcs.sql#L148-L191) together so an active job can move. Preserve its original dates. Record approved hours, price, cost, date and approver in a revised budget or a checked register feeding the daily comparison.

**Acceptance test.** A missing shift, a corrected shift, an approved addition and a schedule extension each produce the expected daily comparison. The team can explain the warning in the worked example.

### Dec 24–Jan 3 — Reconcile on worked days

Check shifts and charges each workday. Mark field completion, stop projecting future shifts, then reconcile payroll, costs and billing before final close. Reconcile all paid time, including time on other jobs, non-job time and uncoded time, and keep daily labor dollars provisional until payroll reconciles. Any one of Matt, Dane or Jackson may sign off once that function is enabled, and a later correction reopens the reconciliation. Capture each variance in Obsidian as an estimating miss, an execution or process issue, or unknown, and name where the lesson goes next. If activity is light, replay a prior case and label live proof pending.

### Jan 4–8 — Expand and automate

Add a second job or crew once the first reconciles. Agree on margin definitions and test date filters and shared crews. Automate the slowest verified handoff and compare a corrected import with the manual record. Trial the AI brief if the data and permissions are ready.

### Jan 9–12 — Decide what can roll out

Apply the acceptance checks in the last section. Assign an owner and review date to each missing payroll run, closeout, live warning or comparable bid.

## How the business learns

Organize the company Obsidian vault around estimating guidance, procedures and job lessons. A dated note about building access can also inform dispatch or onboarding. The same job reference connects these uses to the original evidence.

```mermaid
flowchart TB
    subgraph L["Estimating"]
        direction LR
        A["Compare bid, approved changes and actuals"] --> B["Record the verified cause in Obsidian"]
        B --> C["Check the condition on a later bid or field step"]
        C -->|Compare outcomes| A
    end
    subgraph F["AI reporting"]
        direction LR
        D["Review a brief"] --> E["Explain the error and save a test"]
        E --> G["Check another job and its citations"]
        G -->|Retest after changes| D
    end
```

### From the first shift to the next bid

1. **Capture the starting point.** On the first shift, record the job number, the original accepted estimate version with its hours, cost allowances, price and dates, the dated roster and the coded shifts. The original stays fixed and only a documented approval changes the current budget.
2. **Keep approved changes separate.** Each approved addition or schedule change carries its date, approver and effect and sits beside the original bid.
3. **Sort the evidence.** For each variance, use the records to label it an estimating miss, an execution or process issue, or unknown. Leave it unknown when the records do not prove the cause.
4. **Give the lesson a destination.** A verified lesson goes to a named question on the next comparable site walk, a bid decision note or a field process step, with an owner.
5. **Check the later result.** After comparable jobs, compare outcomes and record whether the lesson helped.

People verify every lesson and approve every change to a bid, formula or field process. Agents and tools may propose changes. No pricing change applies automatically.

### A job lesson the estimator can reuse

Suppose the example job closes at 104 hours. The original variance is 24 hours. Approved work added 16 budget hours, leaving an eight-hour variance against the revised plan. The figures alone cannot attribute those hours to the original bid, the addition or the crew.

> Example closeout note  |  JOB-XXXX, interior demolition. Operations confirmed restricted freight elevator hours. Delay length is unknown. Ask about access windows and debris routes at the next site walk. Link the dated field note, job record and approved change.

Dane decides whether dispatch should also confirm elevator times before the crew arrives. Record who verified the condition, when, and what the next estimator or foreman did with it. Compare absolute percentage errors across similar jobs before and after a change. A repeated pattern can justify testing a calculator change in GitHub against sample bids. Preserve the formula version used for each estimate.

### A correction an agent can reuse

After the figures reconcile and access is approved, trial a read-only brief. Cite the job, source dates and relevant note. If it blames all 24 hours on estimating, [record why](https://www.youtube.com/watch?v=oYPrhYiPaMY&t=443s) and test a different job with a change order. Success means the brief separates approved work and marks the remaining cause unknown without another reminder.

### The longer direction and today’s limits

The longer direction is Slack conversations with agents that hold different responsibilities, such as estimating review, scheduling follow-up, field learning and finance checks. They would share one body of approved job facts and verified field learning, and they would propose improvements for people to verify. This states intent and grants no authority. No agent has access today. The gated read-only brief described above remains the first test. Crew channel limits stay in force, so crew Slack and Calendar carry approved operational details only and never pricing. Any agent access, posting right or write action waits for Matt’s decision under Before an agent gets access and for the dual review the project policy requires.

## How to decide on January 12

Use the following as proposed acceptance tests for the later handoff and the expansion that follows. Release 1 is judged by its own scope readback in the pilot access plan. Record each result as verified live, demonstrated by replay, or pending. A replay proves the calculation. Real work proves whether the team can keep the information current.

| Decision | Evidence required to expand |
| --- | --- |
| Daily coverage | Aim for 90% of expected shifts coded by next workday over ten worked days. Flag every gap. Reconcile all paid hours, including non-job time. |
| Early warning | An excess appears before actual hours exceed budget. Explain which shifts drive it and what operations did. |
| Financial totals | Match hours, expenses, invoices, payments and corrections to source IDs. Check that retrying an import adds zero duplicates. |
| Crew and company | Filter by crew, status and dates. Allocate shared hours once. Separate activity in a period from lifetime results on jobs active in that period. Label pilot totals as covering pilot records only. |
| Learning | A later bid or field process step cites a verified closeout lesson and its result is checked. A second job brief applies the correction and cites the evidence. Track these tests independently. |

### Decisions that control rollout

**Before the first shift.** Agree which travel, loading and shop time belongs to a job and how other paid time is coded. Matt, Dane and Jackson have full cost visibility under the pilot access plan, so confirm where signed approvals and receipts are kept and which finance functions are enabled and when. The restricted register's secure location and owner are not yet identified. The [historical hours gap](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/DISCOVERY_2026-07-31.md#L205-L231) includes several possible causes. Scope the inputs the job, crew and company views need, and list each unanswered decision with an owner and date.

**Before publishing margins.** Set rules for earned revenue, labor burden, overhead and shared crews. Tie one job, one crew and the company view to the [app calculation](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/web/src/lib/jobs/map.ts#L584-L610) and the books. Until then, show hours, billings, collections and costs separately.

**Before an agent gets access.** Decide who may read, draft, edit or send information through an agent. Limit the pilot to approved records. Test [GBrain](https://github.com/garrytan/gbrain) against direct search if lessons become hard to find. Require better retrieval or faster answers at equal accuracy.

Expand verified workflows. Complete [30 days of live use](../BUILD_PLAN.md#30-day-implementation-plan) from the first real entry, even if that extends past January 12. Which entry counts, the G8 estimate and drafts or the first G9 actuals, is unresolved and is for Matt to decide. This roadmap makes no choice, and the question adds no blocker to review, a documentation commit or a push. The windows here are indicative only. Full rollout means daily coverage of all active jobs, reconciled results by job, crew and company, and lessons reused across bids. Track accuracy over several comparable jobs.
