# Scheduled job pilot — later handoff checklist and blank worksheet

Supporting page for the later handoff (G9) of the pilot. The [pilot access plan](2026-12-14-pilot-access-plan.md)
is the single source for gates, access and sequence, and this page does not restate it. It sits under the
[active plan](../../BUILD_PLAN.md#30-day-implementation-plan). It adds no policy, no formula and no permission.
It approves no live action in Gusto, Calendar, GHL, Slack or the app. Matt's latest direction, the pilot access
plan and the active plan win over this page.

**Not executable now.** Release 1 is restricted access plus one fresh, unscheduled bid built once as a local app
estimate, with explicit draft saves, and compared by Jackson with Fillout. The comparison is required. Release 1
runs from the pilot access plan and does not use this page. It includes no automatic adoption or rekey, customer
quote, presentation, acceptance, actuals, payroll, alert, agent or external action. Every step from the pilot bid
checkpoint on belongs to the later handoff, which needs its own design, dual review and Matt's go. The
historical manual booking material and the optional legacy reference are not steps at all.

**First outcome of the later handoff.** One scheduled job tied to the exact accepted price as expected revenue,
the estimated labor person-hours and labor dollars, and shifts by date and worker attributed to that same job and
reconciled to Gusto payroll by hand, with no automatic Gusto import.

## Ground rules

- Only the blank worksheet below lives in Git. Real records never go in the repo or in a crew channel, and none
  is created before the gates open.
- Keep actuals and reconciliation entries in the restricted manual register. **Matt has not yet identified its
  secure location or its owner. Both are open.** Naming them is needed only before actuals entry, once the
  handoff reaches worked shifts. It is not a precondition for release 1 or for the earlier handoff steps. No
  real data goes in Git, and no financial entry happens before that step. Do not improvise a place for it.
- The December 14 access check failed, so no real costs go into the app until access is verified. The register is
  the interim home for real entries once it is designated.
- The Gusto side of this pilot is manual. Staff create the job's project in Gusto by hand, and a person checks
  attribution and the payroll tie-out. Nothing imports from Gusto or pushes to it automatically, and none of it is
  proven in this account yet.
- Matt, Dane and Jackson each have full financial visibility and may enter and correct costs and revenue. Any one
  of them may sign off reconciliation. That applies once those functions are enabled and is a right and not a
  present capability.
- Dane and staff keep quoting, booking and running jobs as they do today, and none of it waits for the pilot or
  depends on any agent's access or permissions.
- Crew Calendar and Slack carry approved operational details only and never pricing.

## How the pilot job gets scheduled

**Existing staff workflow (unchanged, historical manual booking).** Dane or another staff member schedules a job
by adding a Google Calendar event, and that keeps working on the normal timeline. The event is a scheduling
signal. It is not a job record, and the app has not issued it a job number. It may already show an ID of its own.
A job booked this way, or already booked, leaves the app scheduling trial for good and is never also scheduled in
the app. The app does not support adopting a manual event, and nothing here assumes adoption or deletion.

**App path (later handoff only).** The app's Schedule job step is the only thing that issues a permanent
`JOB-XXXX`. In order, mark the estimate as presented, then record acceptance (a status change alone is not
acceptance), then Schedule job, which issues the job number and freezes the baseline. Fillout, Airtable and manual
Calendar events do not enter this path. This is the path as read in source at `9fe7e9b`. It was exercised live
only on August 2026 test jobs. No real job has used it, and no live scheduling or rescheduling was run on
December 14. Scheduling queues main and crew Calendar copies and a Slack message, plus a GHL stage update where
an opportunity is linked. Inbound Calendar sync follows only app-linked events. Use this path only after access
is fixed, after Matt gives the specific live approvals for the actions it triggers, and while one verified owner
holds exclusive scheduling responsibility for the job from the grant through delivery and any recovery.

**Recommended pilot, not a decision to launch.** The existing Schedule job step on a fresh, unbooked accepted app
estimate, once access is cleared. Matt has said he is open to a deliberate scheduling trigger, such as a form or
something that puts a job on the calendar or creates a record, because a job record needs some trigger. That is
openness only. It authorizes no build, change or live action. A Calendar event alone cannot meet the Phase 1
acceptance of the later handoff, which needs a permanent `JOB-XXXX` and a frozen baseline from the app, so a
manual event by itself is at most a historical manual booking and is not the pilot.

Three warnings.

- Never run Schedule job on a job that already has a manual event, because the app creates its own linked copies
  and can double book. That job leaves the app trial.
- Retry safety covers the job number only. Scheduling the same accepted bid again recovers the same `JOB-XXXX`,
  but that does not prove zero duplicate downstream copies, so match external IDs after any retry. Manual ledger
  entries (costs, revenue, hours) have no such protection. Submitting one twice can duplicate a charge or hours,
  so check before re-entering anything.
- Never invent or reserve a `JOB-XXXX`. If the app has not issued one, the field stays empty.

## Pilot bid checkpoint

Matt confirms the pilot bid at G8, before any write for it (plan section 13, step 1). **No bid is chosen yet.**
His feedback on the D0 sample screens comes next, and G3's local build go is a separate decision. The register
designation is not a step ahead of either.

- **Fresh bid only.** Release 1 builds one fresh, unscheduled bid once in the app and once in Fillout, and Jackson
  compares them. The comparison is required and belongs to that G8 authorization. It does not cover the later
  handoff, which has its own separately scoped G9 authorization. Fillout is never adopted automatically and
  nothing is rekeyed into the app automatically.
- **Bid for the later handoff.** A fresh, unbooked bid with the exact customer-accepted version, price and scope.
  The release 1 bid qualifies only if it still meets that test when the grant is made. Otherwise Matt chooses a
  new eligible bid, which needs its own authorization.
- **No old quotes, earlier estimates or existing events.** An earlier accepted estimate or quote is never
  imported, and a job with a manual Calendar event is not the pilot job. An earlier draft of this checkpoint
  allowed carrying an estimate in after a source check, and the plan closes that route. Estimate 1431 and other
  test records stay a separate carryover. They are not the pilot bid, and any GHL push or retry stays held.
- **No duplicate quote or GHL actions.** Do not repeat anything already sent. The Record only switch skips
  sending a proposal and is not an import switch.
- This adds no pricing rule and no variance formula.

## Operator checklist

Later handoff only. Run these in order, each only after the gate for it has opened. A mismatch at any step stops
the handoff with no repricing, and Matt decides.

1. **Confirm the gates.** Has access been verified and has G9 opened this step? If not, no real costs go into
   the app and nothing below runs. The register is checked at step 6, before any actuals entry, and not here.
2. **Confirm the bid is fresh and unbooked.** Check the pilot bid checkpoint. No one has quoted, booked or
   scheduled it outside the pilot, and no manual Calendar event exists for it. If the job is already booked by
   hand, stop. It leaves the app trial for good and Dane keeps booking on his normal timeline.
3. **Record the accepted bid evidence.** Exact customer-accepted version and scope, from the app. Fillout is the
   comparison only. The price is expected revenue, not cash received. Copy the full original baseline once. That
   is cost allowances, crew, original start and finish, the formula and rate version, price, person-hours and
   estimated labor dollars. Approved changes are logged separately with their effects and never overwrite the
   original. Check the delivered quote and the accepted amount against the frozen original. Any difference stops
   the handoff.
4. **Check the full booking read back, then record the job number.** After the single booking, read back
   read-only and confirm every item the plan lists in section 8, step 4. There is exactly one permanent job, and
   immutable budget version 1 is linked to it. `jobs.original_estimate_id` and
   `job_budget_versions.source_estimate_id` each equal the exact accepted estimate's UUID. `jobs.estimate_value`
   and budget version 1 `approved_revenue` each equal the accepted price recorded at acceptance. Budget version 1
   person-hours, labor dollars, allowances and rates match the baseline, and the crew and original dates match.
   Both Calendar event IDs, main and crew, are confirmed. Record the job number the app issued. Any wrong or
   missing value stops the handoff before step 5. So does an uncertain result, an unclear job identity or a
   duplicate. Stop all further effects and retries, read back with Matt, delete nothing, duplicate nothing and
   create no Gusto project.
5. **Set up Gusto by hand.** Only after step 4 matches. A designated person (owner not yet named) looks up or
   creates one project for the job before the first clock-in, so workers can select it. Match the job number.
   Assign the crew. Check the project can be selected before the first shift. If a project already exists, record
   its reference in the crosswalk and do not rename it or create a duplicate. Keep payroll job codes separate from
   the project. Any Gusto change needs Matt's authorization first. A coded shift and its corrections before
   payroll, and a project report after payroll, are not yet proven in this account. Use the manual fallbacks
   until Matt approves otherwise.
6. **Capture each work date.** Before any actuals entry, confirm Matt has named the register's secure location
   and owner. If not, stop. No real data goes in Git and no financial entry happens before that. Compare the roster with the workers actually seen. Record hours per project for
   split shifts. Record missing or uncoded paid time, time on other jobs and non-job paid time as their own lines.
7. **Keep sources.** Every line names its source and any correction. Record amounts exactly as the source shows
   them. This page defines no new cost calculation.
8. **Separate provisional from verified.** Daily labor cost is provisional. Actual paid hours and costs come from
   the payroll period and are recorded in their own section. Unassigned amounts and unmatched corrections stay
   listed until a person resolves them. Hours are held at job level. Infer nothing about individual scopes.
9. **Retry safely.** On a retry or re-import, reuse the same shift line. Never add a second one. Check the
   register and the app before re-entering a charge or hours, since a resubmitted manual ledger entry can
   duplicate them. A missing actual is blank or unknown, never zero.
10. **Reconcile and sign off.** Sign off only when all paid hours and all paid dollars tie to the full roster and
    the whole pay period, including time on other jobs, non-job time and uncoded time, every correction is
    evidenced and nothing is outstanding or unresolved. If any of that fails, do not sign. A person traces each
    unresolved line and records the decision, and the outstanding items stay in their own record apart from the
    sign-off. Any one of Matt, Dane or Jackson may sign, with a date, once the function is enabled. Signing is
    not a payroll operation. Whatever is still unresolved stays unknown and is not folded into a total. A later
    correction reopens the reconciliation and needs a new sign-off.
11. **Capture one lesson** at the end of the job or period. One sentence on what to do differently.

## Blank worksheet

Never fill in this file. Entries in sections D to G, which are actuals and reconciliation, go into the restricted
register only once Matt has designated it and the later handoff reaches worked shifts. Sections A to C compare the
app's records with the accepted bid, and this page does not pick a place to keep them. Section A is an optional
legacy reference and is not executable.

```text
SCHEDULED JOB WORKSHEET (BLANK)

A. OPTIONAL LEGACY REFERENCE (HISTORICAL MANUAL BOOKING, NOT EXECUTABLE)
Not part of release 1 or the later handoff. A job with a manual event leaves the app trial. Leave blank unless
recording history, and never use it to adopt an event or to schedule in the app.
Calendar name ______________________
Calendar event reference (and any ID the event already shows, as written) ______________________
Date as first seen ____________   Current date ____________
Date change history (old to new, who, when) ______________________
Status  [ ] manual event only, left alone  [ ] unresolved
Unresolved note ______________________
Entered by ____________   Date ____________

B. ORIGINAL BASELINE (copy once from the accepted bid, never overwrite)
Fresh, unbooked bid confirmed  [ ] yes     Release 1 Fillout comparison done (G8, required)  [ ] yes
Bid version (exact, the customer-accepted app version) ______________   Source  [ ] App (Fillout is comparison only)
Delivered quote and accepted amount match the frozen original  [ ] yes   [ ] difference, stopped for Matt
Formula and rate version used by the bid ______________________
Accepted by / date ______________________
Accepted price = expected revenue (not cash) ______________
Original total person-hours ______________
Estimated labor dollars ______________
Original cost allowances (one line each, as in the bid)
  Allowance ______________  Amount ______
  Allowance ______________  Amount ______
Crew in the bid ______________
Original start date ____________   Original finish date ____________
Booking read back before any Gusto project (read-only, every line must match)
  Permanent jobs found for this accepted estimate ____   [ ] exactly one
  Budget version 1 (immutable) linked to that job  [ ] yes   [ ] only one version 1
  jobs.original_estimate_id equals the accepted estimate UUID  [ ] match   UUID read ______________________
  job_budget_versions.source_estimate_id (version 1) equals that UUID  [ ] match   UUID read ______________________
  jobs.estimate_value equals the accepted price  [ ] match   Value read ______________
  Budget version 1 approved_revenue equals the accepted price  [ ] match   Value read ______________
  Budget version 1 person-hours  [ ] match   labor dollars  [ ] match   allowances and rates  [ ] match
  Crew  [ ] match   Original start and finish dates  [ ] match
  Main Calendar event ID confirmed ______________   Crew Calendar event ID confirmed ______________
  Unclear job identity, uncertain result or duplicate  [ ] none
    [ ] present, all effects and retries stopped, read back with Matt, nothing deleted or duplicated
  [ ] mismatch or missing value, stopped for Matt, no Gusto project created
Read back checked by ____________   Date ____________
Job number issued by app (leave empty if none) ______________________

B2. APPROVED CHANGES (separate from B, one line each)
  Change ref ______  Date ______  Approved by ______  Added hours ______  Price effect ______
  Cost allowance effect ______  Start or finish date effect ______  Evidence ______
  Change ref ______  Date ______  Approved by ______  Added hours ______  Price effect ______
  Cost allowance effect ______  Start or finish date effect ______  Evidence ______

C. GUSTO PROJECT (only after every booking read back line matched)
Project name as it appears in Gusto ______________________
Existing project reference (crosswalk) ______________________
Job number matched  [ ] yes  [ ] not yet issued
Project looked up or created by (designated person) ______________   Date ____________
Crew assigned ______________
Selectable before first shift  [ ] checked   Checked by ____________   Date ____________
Payroll job code (kept separate from project) ______________

D. DAILY LABOR LINE (repeat per worker per date)
Work date ____________
Shift line ID (reuse on retry) ______________
Worker on roster ______________   Worker observed  [ ] same  [ ] different ______________
Hours by project (split shifts)
  Project ______________  Hours ______
  Project ______________  Hours ______
Missing or uncoded paid time  Hours ______  Note ______________
Time on other jobs  Hours ______  Note ______________
Non-job paid time  Hours ______  Note ______________
Provisional daily labor cost (as reported, not recalculated) ______________
Source reference ______________________
Correction reference (if any) ______________________

E. PAYROLL PERIOD (VERIFIED)
Period start ____________   Period end ____________
Verified hours for this job ______________
Verified cost for this job ______________
Source reference ______________________
Unassigned amount ______________   Unmatched corrections ______________
Paid hours tie to the full roster and period (other jobs, non-job and uncoded included)  [ ] yes  [ ] no
Paid dollars tie to the period total  [ ] yes  [ ] no
Hours and cost checked against roster and payroll by (person) ______________   Date ____________

F1. OUTSTANDING ITEMS (a separate record, never part of the sign-off, and any open item blocks sign-off)
Outstanding items (open decisions, missing shifts, unmatched charges, owner and date each) ______________________
Lines still unresolved (list IDs) ______________________
Decision for each, with reason ______________________

F2. SIGN-OFF (do not sign unless every line below is yes)
All paid hours tie to the full roster and period, including other jobs, non-job and uncoded  [ ] yes  [ ] no
All paid dollars tie to the period total  [ ] yes  [ ] no
Every correction evidenced (reference each) ______________________   [ ] yes  [ ] no
Nothing outstanding or unresolved  [ ] yes  [ ] no
Reviewed by ____________   Date ____________
Signed off by (any one of Matt, Dane or Jackson) ____________   Date ____________
Reopened by a later correction  [ ] no  [ ] yes (date, reason, new sign-off) ______________________

G. LESSON
One lesson ______________________________________________
```
