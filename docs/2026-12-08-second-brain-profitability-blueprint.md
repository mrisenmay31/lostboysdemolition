# Lost Boys Demolition

Second brain and job profitability blueprint  |  December 8, 2026

> **Reference only (2026-12-14).** This blueprint predates the December 14 direction. Current direction is in the [30-day roadmap](2026-12-14-profitability-roadmap.md), and the active plan is in [BUILD_PLAN.md](../BUILD_PLAN.md#30-day-implementation-plan). Agent access described below is not granted, and the [pilot access plan](work/2026-12-14-pilot-access-plan.md) gives agents no app, data or financial authority. See [Decisions that control rollout](2026-12-14-profitability-roadmap.md#decisions-that-control-rollout). Current status is in [current state](work/current-state.md).

## What we’re building

Open a job on any workday and see what Lost Boys bid, what the crew has used through the latest daily update, and when Dane expects the job to finish. After closeout, use the same record to explain the difference and improve the next comparable bid.

The job number ties the system together. When an accepted estimate is scheduled, the app creates JOB-XXXX and preserves the original budget. Every time entry, charge, invoice, calendar event, and job lesson can then point back to that job. Rescheduling or revising a budget keeps that identity intact.

### How information travels

```mermaid
flowchart TD
    A["Accepted estimate"] --> B["Schedule job · create JOB-XXXX and original budget"]
    B --> C["Supabase job record"]
    G["Gusto · employee hours"] -->|daily| C
    E["Coast · job charges"] -->|daily| C
    R["GoHighLevel / Stripe · invoices and payments"] --> C
    D["Google Calendar · Dane’s expected finish"] --> C
    C --> V["Job, crew and company views"]
    C --> I["AI job brief"]
    O["Obsidian · lessons and playbook"] --> I
```

Supabase holds the numbers. Obsidian holds the company’s explanations, operating procedures, and estimating guidance. An agent can read permitted job figures and the related notes together. GitHub holds the software, calculation logic, and tests. A company-owned vault can start with three sections for estimating guidance, operating procedures, and job lessons. Each lesson links to a job record. Software can retrieve the note by job number through a permissioned copy of the vault.

## What the daily job view shows

Read the job from left to right. Show revenue, labor hours, labor cost, and other job costs side by side wherever figures are available.

**Original bid.** Freeze the accepted price, estimated crew hours, and cost allowances at scheduling. Keep this version available after every change.

**Current approved budget.** Show approved changes to price, hours, and costs with their effective dates. A schedule extension alone changes only the expected finish.

**Actuals through the last update.** Show today’s hours, cumulative hours, job-coded expenses, amounts invoiced, and payments received. Display the last update for each source and flag missing entries. Billed and collected amounts stay visible separately while the revenue definition is open.

**Expected finish or final result.** For active jobs, show Dane’s expected finish and identify any assumptions behind a cost forecast. For completed jobs, show the final comparison once time, charges, and billing have been reconciled.

### A day on one job

Illustrative figures. A job was bid at 80 labor hours. By Tuesday night the crew has logged 40. On Wednesday, three employees each log eight hours to the job. Wednesday used 24 hours, or 30% of the original budget. Cumulative use is 64 of 80 hours (80%), leaving 16 budgeted hours. That percentage measures labor consumed. The amount of work remaining is a separate question.

If Dane extends the Google Calendar event by one day, the dashboard should show the new expected finish. If an approved change order adds 16 hours, the dashboard shows 64 of the original 80 (80%) and 64 of the revised 96 (67%, rounded). Employees continue clocking into the job once per shift or job change. Foremen do not need to divide the day by scope.

Filters should support job, crew, company, status, and date range. Label hours or charges incurred during the selected period separately from lifetime totals for jobs active in that period. A job worked by two crews should count once in the company total. Crew margin and overhead allocation remain open.

## How one job improves the next bid

```mermaid
flowchart LR
    A["Bid + actuals"] --> B["Closeout variance"]
    B --> C["Job evidence"]
    C --> D["Obsidian lesson"]
    D --> E["Compare similar jobs"]
    E --> F["Proposed rule · GitHub review"]
    F --> G["Test and release"]
    G --> H["Future bids"]
    H --> A
```

Consider the same 80-hour bid finishing at 104 hours. That is a 24-hour overrun against the original bid. If approved added work carried 16 hours, the variance against the revised budget is eight hours. The ledger tells us how large each difference is. It takes job evidence to explain why.

**What an agent could do.** Read the same job-level totals the dashboard displays, retrieve the Obsidian note by job number, and identify similar closed jobs. A useful brief gives the comparison, the update date, links to the evidence, and any missing inputs. An uncoded shift or unmatched invoice should appear as an open item.

**What the playbook captures.** If Dane confirms that restricted elevator access slowed debris removal, record the job number, observed condition, supporting evidence, and any competing explanation. Jackson can find that lesson before the next interior demolition bid. One job can justify a site-walk question. Repeated, comparable results can support a proposed allowance change.

**How a decision reaches software.** A calculator proposal can link to the supporting lessons, show the effect on sample bids, and go through review in GitHub. A released rule applies to future estimates. Retaining the rule version on each new bid lets Lost Boys later check whether estimate accuracy improved. Who may draft, approve, or apply changes is a decision for a later session.

The same structure can serve more than profitability. A scheduling tool could retrieve a job’s access restrictions, or an estimator could find a site-walk procedure and the jobs that led to it. Both can use the same job references and company playbook.

## What exists and what to prove

The repo already contains estimate versions, scheduling that creates a job number and original budget, manual financial entries, a job-health calculation, and calendar integration code. Its September handoff described the estimate builder as live and real-job adoption as pending. Treat the daily cross-system workflow below as a build target.

**Gusto time and labor.** Test that scheduling makes the same job number selectable for assigned employees and that job-coded hours can be retrieved before payroll closes. Reconcile a corrected shift against payroll. If daily labor dollars are estimated from rates, label them provisional until payroll costs are available.

**Coast expenses.** Test that a foreman can select the new job when coding a charge and that the posted transaction returns with the same job reference. Verify a refund or correction. Keep unmatched charges visible for assignment.

**GoHighLevel and Stripe billing.** Invoicing currently runs through GoHighLevel using Stripe. Trace one invoice, partial payment, and any refund to the job. Keep source IDs so the same event arriving from both tools is counted once. Identify payments collected elsewhere during reconciliation.

**Google Calendar.** Dane already adjusts crew schedules here. Verify that changing the end date on an app-linked event updates an in-progress job. The existing inbound logic limits updates to scheduled jobs. Keep the original finish date available for comparison.

### First milestone

Follow the repo’s 30-day manual-first plan. Start with one real job from accepted bid to closeout, then repeat across active jobs. Use manual entry or verified exports while the handoffs are tested. The pilot succeeds when Matt can trace a daily budget figure to its source, explain a closed-job variance, and retrieve that lesson while preparing a later bid.

Later sessions will settle how to define profit at job, crew, and company level, what actions agents may take and who approves them, and where signed originals and receipts will be retained. Before exposing financial data, verify access to the app and the agent’s data sources. The September handoff recorded owner authentication as dormant.

**Project references**

[Build plan](https://github.com/mrisenmay31/lostboysdemolition/blob/3d42d57/BUILD_PLAN.md) · [App handoff](https://github.com/mrisenmay31/lostboysdemolition/blob/3d42d57/NEXT_SESSION_PROMPT.md) · [Scheduling and budget](https://github.com/mrisenmay31/lostboysdemolition/blob/3d42d57/supabase/migrations/20260819170000_schedule_estimate_rpc.sql) · [Calendar update rules](https://github.com/mrisenmay31/lostboysdemolition/blob/3d42d57/supabase/migrations/20260824151000_calendar_inbound_rpcs.sql) · [Job-health calculation](https://github.com/mrisenmay31/lostboysdemolition/blob/3d42d57/web/src/lib/profitability/calculateJobHealth.ts)
