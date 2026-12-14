# Lost Boys Demolition

## 30-day profitability and second brain roadmap

**December 14, 2026 – January 12, 2027** (proposed calendar window)

## Which jobs need attention today?

Each morning, the owner should be able to see how much labor a job has consumed, whether the crew can finish inside the approved budget, and which figures still need checking. At closeout, the estimator should be able to use what happened on that job when pricing the next one.

Run one real job through the app while testing each connection against manually checked figures. Expand to more jobs as each source reconciles. This hybrid approach updates the [original pilot sequence](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/BUILD_PLAN.md#L109-L135) and builds on the [December blueprint](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/docs/2026-12-08-second-brain-profitability-blueprint.md).

| Target | Milestone | Evidence to bring to review |
| --- | --- | --- |
| Dec 14–18 | One live job | Accepted bid, job number and first coded shifts |
| Dec 19–23 | First release | Budget used, projected finish and missing shifts |
| Dec 24–Jan 3 | Reconciliation | Verified shifts, posted charges and a closeout or replay |
| Jan 4–8 | Wider trial | Second job or crew and a tested import or documented blocker |
| Jan 9–12 | Rollout decision | Reconciled totals, exceptions and the next bid test |

### Three outcomes to judge on day 30

**Daily profitability.** Compare actual and projected results for active and finished jobs. Filter by job, crew, company and date. Flag gaps beside the figures they affect.

**Better estimates.** Trace one closeout finding to a site-walk question or a documented bid decision. Compare later results on similar jobs.

**A company second brain.** Keep field knowledge in Obsidian and job figures in Supabase. Test whether an AI brief can use both and cite the evidence after access and data quality checks pass.

## What the team starts with

As of December 14, the team still estimates through Fillout and Airtable. The owner maintains the crew schedule in Google Calendar. Employees use Gusto, foremen use Coast, and GoHighLevel (GHL) handles invoicing through Stripe. The app’s [September handoff](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/NEXT_SESSION_PROMPT.md#L15-L56) recorded a deployed estimate builder and an outstanding GHL document check on test estimate 1431. Real-job adoption is the first milestone.

### What the app can already do

The app saves estimate versions. [Scheduling an accepted estimate](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/supabase/migrations/20260819170000_schedule_estimate_rpc.sql#L616-L660) creates a job number, preserves the original budget and records the original dates. The dashboard can compare financial figures, accept manual entries and use a remaining-work estimate. These findings come from revision 8c86d56. Live accounts still need verification.

**Gaps that affect the pilot.** The [labor calculation](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/web/src/lib/jobs/map.ts#L255-L279) uses edit time to judge freshness and treats missing hours as zero. Require hours for worked shifts. The app needs a way to record approved budget revisions and mark work started and finished. Calendar changes for active jobs and crew, company and date filters also need work. The last handoff recorded owner sign-in as disabled. Restrict access before sharing costs.

### Proposed responsibilities

**Finance — Matt.** Check hours against the roster, match expenses and billing, and own the daily list of exceptions. Measure the time this takes.

**Operations — Dane.** Maintain the expected finish in Calendar. Confirm changes to staffing, workdays or site conditions when the projection needs attention.

**Estimating — Jackson.** Verify the accepted bid, compare it with the existing estimate, and use prior job lessons on the next relevant site walk.

**Field team.** Select the job at clock-in or when changing jobs. Foremen assign charges to the same number. Report total hours per job across all scopes.

**App developer.** Build the missing controls, test each connection against manual records, and document how to correct or retry a failed import.

## How the systems share a job

Scheduling an accepted bid creates a permanent job number. Make that number available to assigned workers and foremen the same day. Store each provider’s own identifier alongside it so reschedules, retries, split payments and corrections reach the right job.

```mermaid
flowchart TB
    A["Schedule accepted bid"] --> B["Lost Boys app + Supabase<br/>JOB-XXXX and original budget"]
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

| Source | Test with a real record | Fallback during trial |
| --- | --- | --- |
| Gusto | Make the job selectable on scheduling day. Check a shift and a correction before payday. | Match timesheets to the roster. Confirm untagged hours with the foreman. |
| Coast | Make the job selectable for expenses. Trace a charge and a refund or correction. | Match the export by transaction ID. Review uncoded charges. |
| Calendar | Move an active job. Preserve its first finish date and recalculate planned shifts. | Copy the dated change and confirm staffing by exception. |
| GHL and Stripe | Connect invoice, partial payment and refund to one job without double counting. | Match both IDs manually. Record checks separately. |

Gusto’s [Project tracking report](https://support.gusto.com/article/202018885100000/gusto-project-tracking-for-admins) excludes hours awaiting payroll. Its dashboard shows tracked hours sooner. Test a dated, employee-level source before relying on daily imports. Mark labor dollars provisional until payroll reconciles.

GitHub holds integration code, calculation rules, agent instructions and tests. The app supplies both dashboard and brief with the same figures and last complete date. Obsidian notes link back to job records by job number.

## What the first release should show

Illustrative job. An approved addition increases the original 80-hour bid by 16 hours. At Tuesday’s close, the crew has logged 64 hours. Wednesday’s entries are overdue. The morning view should show the gap immediately.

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

Run the live job and test the software in parallel. The dates are targets. Advance each connection when it reproduces the manual record, including a correction.

### Dec 14–18 — Establish the baseline

Restrict [financial page access](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/web/src/app/%28app%29/jobs/layout.tsx#L25-L38) to authorized users and test anonymous access before entering real costs. Check test estimate 1431 in GHL. Compare one real bid in the app with Fillout, then schedule it once. Record original hours, price, costs, crew and finish. Set the rule for travel and loading time. Start the Obsidian vault and test each handoff.

**Acceptance test.** One job number connects the accepted bid, crew roster and first daily record. A retry creates no duplicate. Each unproven connection has a manual fallback.

### Dec 19–23 — Release the daily view

Add start and completion controls. Update the [Calendar webhook](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/supabase/functions/google-calendar-webhook/handlers.ts#L314) and [database rule](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/supabase/migrations/20260824151000_calendar_inbound_rpcs.sql#L148-L191) together so an active job can move. Preserve its original dates. Record approved hours, price, cost, date and approver in a revised budget or a checked register feeding the daily comparison.

**Acceptance test.** A missing shift, a corrected shift, an approved addition and a schedule extension each produce the expected daily comparison. The team can explain the warning in the worked example.

### Dec 24–Jan 3 — Reconcile on worked days

Check shifts and charges each workday. Mark field completion, stop projecting future shifts, then reconcile payroll, costs and billing before final close. Capture a variance in Obsidian. If activity is light, replay a prior case and label live proof pending.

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
        B --> C["Check the condition on a later bid"]
        C -->|Compare outcomes| A
    end
    subgraph F["AI reporting"]
        direction LR
        D["Review a brief"] --> E["Explain the error and save a test"]
        E --> G["Check another job and its citations"]
        G -->|Retest after changes| D
    end
```

### A job lesson the estimator can reuse

Suppose the example job closes at 104 hours. The original variance is 24 hours. Approved work added 16 budget hours, leaving an eight-hour variance against the revised plan. The figures alone cannot attribute those hours to the original bid, the addition or the crew.

> Example closeout note  |  JOB-XXXX, interior demolition. Operations confirmed restricted freight elevator hours. Delay length is unknown. Ask about access windows and debris routes at the next site walk. Link the dated field note, job record and approved change.

Record who verified the condition, when, and what the next estimator did with it. Compare absolute percentage errors across similar jobs before and after a change. A repeated pattern can justify testing a calculator change in GitHub against sample bids. Preserve the formula version used for each estimate.

### A correction an agent can reuse

After the figures reconcile and access is approved, trial a read-only brief. Cite the job, source dates and relevant note. If it blames all 24 hours on estimating, [record why](https://www.youtube.com/watch?v=oYPrhYiPaMY&t=443s) and test a different job with a change order. Success means the brief separates approved work and marks the remaining cause unknown without another reminder.

## How to decide on January 12

Use the following as proposed acceptance tests. Record each result as verified live, demonstrated by replay, or pending. A replay proves the calculation. Real work proves whether the team can keep the information current.

| Decision | Evidence required to expand |
| --- | --- |
| Daily coverage | Aim for 90% of expected shifts coded by next workday over ten worked days. Flag every gap. Reconcile all paid hours, including non-job time. |
| Early warning | An excess appears before actual hours exceed budget. Explain which shifts drive it and what operations did. |
| Financial totals | Match hours, expenses, invoices, payments and corrections to source IDs. Check that retrying an import adds zero duplicates. |
| Crew and company | Filter by crew, status and dates. Allocate shared hours once. Separate activity in a period from lifetime results on jobs active in that period. |
| Learning | A later bid cites a closeout lesson. A second job brief applies the correction and cites the evidence. Track these tests independently. |

### Decisions that control rollout

**Before the first shift.** Agree which travel, loading and shop time belongs to a job and how other paid time is coded. Confirm who can see costs and where signed approvals and receipts are kept. The [historical hours gap](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/DISCOVERY_2026-07-31.md#L205-L231) includes several possible causes.

**Before publishing margins.** Set rules for earned revenue, labor burden, overhead and shared crews. Tie one job, one crew and the company view to the [app calculation](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/web/src/lib/jobs/map.ts#L584-L610) and the books. Until then, show hours, billings, collections and costs separately.

**Before an agent gets access.** Decide who may read, draft, edit or send information through an agent. Limit the pilot to approved records. Test [GBrain](https://github.com/garrytan/gbrain) against direct search if lessons become hard to find. Require better retrieval or faster answers at equal accuracy.

Expand verified workflows. Complete [30 days of live use](https://github.com/mrisenmay31/lostboysdemolition/blob/8c86d5604a3335dfc484494b892cae8e9cc6fbf0/BUILD_PLAN.md#L109-L135) from the first real entry, even if that extends past January 12. Full rollout means daily coverage of all active jobs, reconciled results by job, crew and company, and lessons reused across bids. Track accuracy over several comparable jobs.
