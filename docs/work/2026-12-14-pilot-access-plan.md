# Pilot access plan — restrict the app to three people, then run one fresh bid

**Status.** Proposal only, December 14, 2026. Source is read at base `ec084986930c0eedcd846d3a7f65ce8e8b6d1b02`. Its `web/` and `supabase/` trees match
`9fe7e9b31ef5751e9a4b3421290ca5e1bd1e982f` (checked locally with `git diff`). This plan approves no build, migration, provisioning, deploy, data entry or live
action. Governing documents are the [model policy](../../CLAUDE.md#model-assignment-and-advisor-policy-matt-2026-12-14), the [agent
workflow](../development/agent-workflow.md), the [December roadmap](../2026-12-14-profitability-roadmap.md) and the [active
plan](../../BUILD_PLAN.md#30-day-implementation-plan). Matt's latest direction outranks all of them.

## 1. Scope and closed states

**Release 1 (this plan): access only.** Restrict the app to Matt, Dane and Jackson. Enable only operations proven to be local database work. Hard-stop
everything else in code. No deployment has a switch that turns a held operation on.

**Later, separately gated (G9).** Every outside effect: GHL, Calendar, Slack, stage moves, scheduling. Each needs its own design, dual review and Matt's go
(section 8). Nothing in release 1 implies it.

**Unchanged.** Existing live workflows and manual staff operations. This plan edits none of them and treats none as proof of safety. Today Dane or staff add
the Calendar event by hand. Gusto holds time and payroll with projects created by hand. Fillout and Airtable keep running. GHL issues customer invoices
through Stripe. No payroll connector, no calculator change, no new formula, no quoted price moves.

**Three states for every operation.** Anything not listed in section 6 is Held.

| State | Meaning | Opens by |
|---|---|---|
| **Allowed** | Proven local, eligible users only | Proof recorded (section 11). An Allowed row with no recorded proof is Held. |
| **Held** | Hard stop in code. Needs an approval that does not exist yet | A G9 grant, or the later reviewed change named in its row |
| **Denied** | Authority is granted to nobody under this plan | A new decision from Matt and a new reviewed build |

**A gate that is unapproved, unclear or past its end condition is closed, and a step that needs it does not run.** An approval names its scope, executor,
exact environment or record and end condition, and it does not carry to another record, environment or date.

## 2. Decisions by Matt, and the authorities kept apart

- Matt, Dane and Jackson are equal. Each may see full financial detail including payroll dollars and margins, enter and correct actual costs and revenue,
  and sign off labor-to-payroll reconciliation. Any one of the three may sign off.
- Official workflow stays manual until a gate says otherwise. Real costs enter the app only after a new verification passes (G7, G8).
- Nothing decided or checked establishes who holds an Auth user or workforce profile. The identity inventory (G2) settles that first.

| Authority | Who holds it in release 1 | Notes |
|---|---|---|
| **Financial.** See all detail, enter and correct costs and revenue, sign off payroll reconciliation | Matt, Dane, Jackson, equally | Entry and correction run in the restricted register (section 7). The app's own writes open only as section 6 allows. |
| **Pricing.** Quote override, discount, revision, markup, direct status change | Nobody | The unmodified calculator sets the price. Acceptance records the server-computed price and version. |
| **Admin.** Profiles, roles, invitations, staff accounts | Matt, outside the app | Dane and Jackson get no admin right. No new admin. Owner role gives no app access by itself. |
| **Operations.** Schedule, cancel, resolve exceptions, push to GHL, stage moves | Nobody | Held until G9. |
| **Payroll operation.** Running payroll in Gusto | Not granted | Sign-off of a reconciliation is not a payroll operation. |

## 3. Evidence

| Class | Covers | Does not cover |
|---|---|---|
| **Verified live** (December 14, read-only, approved by Matt) | Anonymous HEAD requests to the jobs and estimates list pages were accepted. An active owner profile exists. | Who holds which Auth user or profile, their roles or states. No sign-in, write or action call was tried. |
| **Recorded history** | Dated entries in `CLAUDE.md`, `BUILD_LOG.md`, `docs/work/current-state.md` | Not re-read today. Never a current check. |
| **Local source** | Files at the base above | Reading source is not observed behavior. Section 4 is source reading only. |
| **Proposal** | Everything from section 5 on | None of it is built, reviewed or approved. |

## 4. What the code does today (local source at base)

| Finding | Evidence |
|---|---|
| Owner auth is off unless `OWNER_AUTH_ENABLED` is exactly `true`, so a missing variable means open | `web/src/lib/workforce/authMode.ts:32` |
| The proxy returns early when the flag is off and its matcher excludes `/estimates` | `web/src/proxy.ts:27`, `web/src/proxy.ts:67` |
| `/jobs` layout and `/` skip every session check when the flag is off | `web/src/app/(app)/jobs/layout.tsx:25`, `web/src/app/(app)/page.tsx:21` |
| Pages read through the service-role client with no session read | `web/src/lib/supabase/admin.ts`, `web/src/app/(app)/estimates/page.tsx`, `web/src/app/(app)/jobs/[jobNumber]/page.tsx` |
| Server actions trust a client-sent name checked against a fixed list of three. `pushEstimateAction` checks nothing | `web/src/lib/estimator.ts`, `web/src/app/(app)/estimates/actions.ts:81`, `:280`, `web/src/app/(app)/jobs/actions.ts:72` |
| Roles are `pending`, `owner`, `foreman`. An owner manages every profile through RLS | `supabase/migrations/20260818143000_workforce_auth_boundary.sql` |
| Sign-in is invite-only (`shouldCreateUser` false). `getWorkforceSession` already uses `getUser()` | `web/src/app/auth/sign-in/page.tsx`, `web/src/lib/workforce/profile.ts:43` |
| Reading a job detail inserts a forecast snapshot and bumps `last_forecast_at` | `web/src/lib/jobs/healthRepo.ts:689` to `:764` |
| Cost and revenue creates record a name only and pass a null actor id | `web/src/lib/ledger/repo.ts:146`, `supabase/migrations/20260826150000_manual_ledger_rpcs.sql:85` |
| The GHL push writes labor cost, overhead, profit and true margin into custom fields, and markup and true margin into the Scope Notes text | `web/src/lib/ghl/estimateFields.ts:192`, `:277` to `:284` |

## 5. Access model

**Eligibility needs all four.**
1. `getUser()` returns a verified Auth user. Never `getSession()`, a cookie, an email or a display name.
2. The Auth user id is one of exactly three ids in a server-only variable (proposed `FINANCE_PILOT_AUTH_IDS`), taken from the G5 re-read and never written to
   the repo. A value that is absent, empty, malformed, duplicated or not exactly three valid ids denies everyone.
3. A `workforce_profiles` row for that id has `active` true.
4. Its role is `owner` (the existing active owner profile, if G2 maps it to one of the three) or `finance_staff`.

Everything else is denied: an unknown, inactive or unassigned user, an owner outside the three ids, `foreman` and `pending`. An owner role gives no access
by itself. A signup setting is not permission.

**Role.** `finance_staff` is a typed, non-admin role added by migration. Reusing `owner` would let Dane and Jackson administer every profile through
`workforce_owner_all`. The migration replaces the role CHECK and adds no policy, so `workforce_self_read` stays select-only. Until it is deployed, code
that meets an unknown role already normalizes it to no profile, which fails closed.

**Enrollment order (each step needs the one before it).**
1. **G2 inventory, read-only.** For each of the three, one result: matched, no Auth user, no profile, profile inactive or role mismatch. It also lists any
   other active profile. It creates no user, sends no invitation, changes no profile and signs in as nobody. Results go to Matt privately. No email, id or
   other identifier appears in this plan, any repo file or any review brief.
2. **Gaps.** Matt decides each gap himself. Any provisioning (creating a user or sending an invitation) needs his separate go per person, and is an Auth
   write plus an email.
3. **G4 migration applied** before any `finance_staff` assignment.
4. **Assignment.** `finance_staff` for Dane and Jackson. Matt keeps his owner profile. No one else gets owner. No new admin.
5. **Re-read.** After any change, re-read all three exact mappings (person, Auth id, role, active) privately and compare them with the list that will be set
   as the allowlist. Any difference stops before deploy.
6. **Verify** before deployment (G6) and before live admission (G7).

**Revocation.** Setting one profile inactive denies that person on their next request and leaves the other two working. Removing an id from the variable is
a redeploy, not an instant change. A malformed variable, including fewer than three ids, denies everyone.

**Single guard** (proposed `web/src/lib/access/financeAccess.ts`). Returns `{ authUserId, displayName, role }` or a typed denial (`unauthenticated`,
`not_enrolled`, `inactive`, `misconfigured`). It ignores `OWNER_AUTH_ENABLED`. The old flag and its branches are deleted from protected code.

**Where it runs.** Independent of the proxy and layouts: the first statement of every `page.tsx` under `/estimates` and `/jobs`, and of every exported
function in every `"use server"` file, before arguments are read. The proxy matcher grows to `/estimates` for refresh and the sign-in bounce only and is
never the control. Every protected page is `force-dynamic`.

**Actor.** The guard supplies the verified Auth UUID and display name. Client name arguments and the picker chip are removed from protected calls with no
fallback. Where a write persists an actor, it persists that UUID. Where the underlying RPC cannot persist it, that action is Held until a reviewed change
proves persistence. Older rows keep their legacy values (`selected_identity` or null) and are labeled legacy, never backfilled. An enrolled user is
deactivated and never deleted, because of foreign keys to `auth.users`.

**Outside the guard, by design.** Sign-in, the auth callback, sign-out and a static no-access page carry no business data and are reachable by anyone.
Staff admin (profiles, invitations) is done by Matt in Supabase, outside the app. Bootstrap and Auth setup are likewise outside. Sign-out clears the session
and the next protected request denies. A signed-in ineligible user lands on the no-access page, never a redirect loop. Supabase Auth traffic (login email,
session and token refresh, last-sign-in stamp) is not a business effect, but it is a send or a write, so each use during verification needs its own go
(section 12).

**Left as is.** Edge functions, cron and webhooks keep their secret-based auth and are out of scope. Crew members have no app surface. MFA and a staff
admin screen are not implied.

## 6. Actions, effects and states in release 1

**Rules for every row.** A Held or Denied action returns a fixed denial as the first statement after the guard, before it reads arguments. It makes no
domain write, outbox row, push-state row, retry counter, pending marker or outside call, and it stores nothing, so nothing can replay later. A mixed action
(local leg plus outside leg) is Held as a whole. A linked estimate or a job that exists is Held where a row says so. A registry in code lists every exported
server action with its state, and an unregistered action is Held. No environment variable, flag or setting turns any Held row on in any deployment.
Effects below are read from source and are treated as possible until proven otherwise.

| # | Operation | Effect | State | Condition |
|---|---|---|---|---|
| R1 | Read estimate and job list and detail pages, rates, scope library | Database reads | **Allowed** | No write on render. Job detail is **Held** until T5 removes the snapshot write from the render path. A page that calls an outside system at render is Held. |
| E1 | Save draft, discard draft | Local drafts table | **Allowed** | A draft carrying a GHL identity cannot be promoted. |
| E2 | Create estimate, including draft promotion, with no GHL identity | Local rows and audit | **Allowed** | The server recomputes with the unmodified calculator and stored rate snapshot, and ignores any client total, quoted price, override reason or markup. Typed line prices are accepted only as a split that sums exactly to the server total. A draft payload is never trusted for price. |
| E3 | Create estimate with a GHL identity (GHL-first) | Links to GHL, may move a stage | **Held** | G9 |
| E4 | New-estimate GHL prefill and contact search | Reads live GHL data | **Held** | G9 |
| E5 | Link, create contact or create opportunity | Writes GHL | **Held** | G9 |
| E6 | Push estimate to GHL, and any retry | Writes GHL. Payload carries margin, overhead, labor and markup (section 4) | **Held** | G9, and only with the payload in section 8 |
| E7 | Present, record acceptance, reverse acceptance | Unlinked: local. Linked: follow-on GHL stage move | **Allowed** only for an estimate with no GHL identity and no job. Otherwise **Held** | Acceptance stores the server-computed price and version, never a client value. Proven local first. |
| E8 | Revise (new version) | Reprices | **Denied** | Pricing authority |
| E9 | Direct status update | Bypasses the lifecycle | **Denied** | Pricing authority |
| E10 | Quote override or discount | Reprices | **Denied** | Pricing authority |
| J1 | Schedule job | Mints a job and budget, queues Calendar (main and crew), Slack and GHL | **Held** | G9 |
| J2 | Cancel scheduled job | Queues Calendar deletion and GHL stage move | **Held** | G9 |
| J3 | Resolve schedule exception, including dismiss | Can queue Calendar recreation or Slack | **Held** | G9 |
| J4 | Resolve a job alert | Local for a category overrun alert, which sends no Slack | **Allowed** for that kind only. Calendar-watch and exception alerts are **Held** | Proven local per kind |
| J5 | Create or correct a cost entry | Reconciliation, and a closed job can queue a reconciliation Slack message. Attribution is a name only | **Held** | An open-job entry may open only through a reviewed change that persists the verified Auth id and proves no outside effect. A closed-job entry stays Held until G9. |
| J6 | Create a revenue entry | Name-only attribution. No correction path | **Denied** | Opens only by a later reviewed type-preserving correction linked to the original, with reason, time and verified actor. Refunds and credits are not a substitute for correcting a payment record. |
| J7 | Forecast override | Local append-only | **Denied** | Not needed for the pilot |

## 7. Interim restricted register

Until J5 and J6 open, actuals live in one designated restricted register for the three people only. Its owner and location are named by Matt, and **no real
data enters it or the app until he names them (G8)**. It carries:
- **Attributable entries.** Each entry names who, when, the amount, the job and the evidence. Corrections are dated amendments, never overwrites.
- **Complete paid time.** All paid time reconciles to the pay period, including split shifts, non-job time, uncoded time and time coded to other jobs. Payroll
  dollars reconcile to the period total.
- **Sign-off.** Any one of the three signs. An unresolved item or an uncited correction blocks sign-off. A later correction reopens the period and needs a
  new sign-off. Signing off is not a payroll operation.
- No new formula. The register uses the existing rates and definitions.

## 8. Later live effects (G9): requirements before any design can pass

G9 is a separate, later design with its own dual review and Matt's go. Each effect class (GHL, Calendar, Slack, stage move) is gated on its own. Retry
safety of the permanent job number covers the job number and nothing else.

**Every grant.** Per action, actor, release, target system and immutable record and version. It binds the exact payload (by hash) and an expiry. It is
consumed once, atomically on the server, in the same transaction as a durable claim. Claims and deduplication cover asynchronous work too. Grants can be
cancelled and revoked. No renewal and no automatic retry on an uncertain result: stop, read back, and a human decides. A refused request is never replayed
and enabling nothing releases a stored item.

**Independent paths must be blocked or proven inert before release.** Older and aliased deployments, the outbox dispatcher and its cron, the nightly crew
digest, the Calendar watch endpoint, inbound webhooks and Airtable automations act without this app's guard. The web guard governs only this app's web
actions. Release needs fresh independent verification of the exact release. A name listing of variables shows that a name exists and never proves what it
holds or which deployment reads it. Rollback is a described procedure with an owner, not an automatic event.

**GHL quote channel. Matt's final choice is pending and the gate stays shut. One channel per record, never both.**
- *Option A, one approved draft from the app.* A strict allowlist of customer-facing scope lines and prices, the customer total and minimal routing ids. No
  raw notes and no hidden economics in any field, note, line description or metadata. A test serializes the payload and fails on anything outside the
  allowlist. A person sends the quote once, separately, in GHL. No vendor action by the app.
- *Option B, one approved manual GHL channel.* Staff create the quote in GHL by hand. The app never pushes.
- Earlier test records, such as estimate 1431 and its GHL objects, stay separate. They are not the pilot bid and this plan neither reuses nor cleans them.

**Calendar and Slack.** Inventory who can read each audience (main Calendar, each crew Calendar, each crew Slack channel, ops Slack) before any effect. A
serialized-payload test per audience proves crew-facing content carries no pricing or margin. Each Calendar target (main and crew) gets a stable external
identity derived from the job, the grant and the target, recorded in a durable claim before the call. An uncertain result (timeout, lost reply, failed id
write) marks the claim uncertain and stops. Recovery is a read back by that identity, and a retry follows only a new human decision. Tests inject success
with a failed id write, a lost reply, a retry and concurrent submits, and assert no duplicate event at either target.

## 9. Gates

All gates start closed. Order: G1 first. G2 any time after G1 and before G5. G3 before G4. Then G4, G5, G6, G7, G8 in order. G9 is later and independent.
No gate implies another.

| Gate | Opens | Who | Scope and end |
|---|---|---|---|
| **G1** | This plan accepted | Matt | Documents only |
| **G2** | Read-only identity inventory | Matt approves. A named executor separate from implementers and reviewers (proposed Claude Sonnet 5.5, Matt confirms) runs it | Reads only. Ends when results reach Matt |
| **G3** | Design and build | (a) UX/UI designs delivered into Paper and approved by Matt before any implementation. (b) Dual adversarial design review of this plan. (c) Matt's explicit build go | Local commits only. Nothing applied or deployed |
| **G4** | Migration applied | Matt's go, named executor | The role CHECK only, exact reviewed file |
| **G5** | Enrollment | Matt only | Section 5 steps 2 to 5. Ends at the exact re-read |
| **G6** | Restricted deploy | Matt's go, named executor | The exact reviewed commit, with the allowlist set from the re-read |
| **G7** | Deployment verification (section 12) | Matt approves scope, and gives a separate go per person's sign-in | Ends on the result in current-state |
| **G8** | First real data entry | Matt. Needs G7 passed and the register named | The named record only |
| **G9** | A live effect | A separate later design, dual review and Matt's go per grant | Section 8 |

## 10. Tasks

Contract first. T1 freezes the guard API, variable name, role name, denial codes and the action registry type. Then lanes run with disjoint paths. Each
implementer has a different verifier. Authentication and financial permissions, migrations and payroll attribution are dual-review categories: Claude Opus
5.5 and the independent Codex reviewer (GPT-6.3 Astra, High reasoning, Standard speed, separate and read-only) each review the design before build, the
resulting change and every fix round, blind to each other, with the same requirements and full base and head SHAs.

| Task | Owns (and nothing else) | Model | Verifier | Runs with |
|---|---|---|---|---|
| D0 UX/UI for Matt's review in Paper: no-access page, sign-in flow, the held and denied states, the register entry points | Paper file only. No repo path | Named by the advisor | Matt | Before G3 |
| T1 Contract | `web/src/lib/access/` (non-test), `web/src/lib/workforce/` | GPT-6.2 Sol | Claude Sonnet 5.5 | First, alone |
| T2 Role migration and pgTAP | one new file in `supabase/migrations/`, `supabase/tests/workforce_staff_role_test.sql` | GPT-6.2 Sol | Claude Sonnet 5.5 | With T1 once the role name is frozen |
| T3 Shell and auth flow | `web/src/proxy.ts`, `web/src/lib/supabase/proxyDecision.ts`, `web/src/app/(app)/layout.tsx`, `web/src/app/(app)/page.tsx`, `web/src/app/(app)/jobs/layout.tsx`, `web/src/app/(app)/estimates/layout.tsx`, `web/src/app/(app)/EstimatorChip.tsx`, `web/src/app/auth/`, `web/src/lib/estimator.ts` (deleted only after T4 and T5 land) | Claude Sonnet 5.5 | GPT-6.2 Sol | T4, T5 |
| T4 Estimates | `web/src/app/(app)/estimates/` except its layout, `web/src/lib/estimates/` including `commercialLifecycle.ts`, `web/src/lib/ghl/`. Verified Auth UUID on every path including status and correction, legacy history preserved, E3 to E6 held, E8 to E10 denied, E7 only as its row allows, GHL serializers unreachable from any allowed path | GPT-6.2 Sol | Claude Sonnet 5.5 | T3, T5 |
| T5 Jobs, snapshot and dispatcher boundary | `web/src/app/(app)/jobs/` except its layout, `web/src/lib/jobs/` (including the snapshot write, `scheduleActions.ts`, `exceptionActions.ts`, `alertActions.ts`), `web/src/lib/ledger/`, `web/src/lib/forecasts/`. No edge-function change | GPT-6.2 Sol | Claude Sonnet 5.5 | T3, T4 |
| T6 Proof suites | `web/src/lib/access/__tests__/` | Claude Sonnet 5.5 | GPT-6.2 Sol | After T3 to T5 |
| T7 Runbooks for G2 and G7 | `docs/runbooks/` new page only | Claude Haiku 5.5 | GPT-6.2 Sol | With T6 |
| T8 Close | `docs/work/current-state.md`, `BUILD_LOG.md` | Claude Haiku 5.5, one writer | Claude Sonnet 5.5 | Last |

Each lane runs only its own directory's tests while siblings are active. One independent verifier runs the full suites once at the end, including the golden
pricing gate (411 tests when last logged), so no quoted price or formula moves. Commits use pathspecs, never `git add -A`. Advisors write nothing.

## 11. Proof (mocked sessions and fixtures, no real data, no live system)

This proves reviewed code and not the deployed environment, which section 12 checks.
- **Every denial.** One matrix-driven suite covers every registered action and page against every denied session: anonymous, not enrolled, `active` false,
  `pending`, `foreman`, a non-listed owner, a wrong Auth id, a missing variable, two or four ids, duplicate or malformed ids, a `getUser()` failure, and a
  signed-out replay of an old cookie. Each page redirects or shows the no-access page with zero repository or admin-client calls. Each action returns the fixed
  denial.
- **Held and Denied rows (E3 to E6, E8 to E10, J1 to J3, J5 to J7, and E7 or J4 when linked or of another kind).** Spies on every outbound client, `fetch`, RPC, outbox, push-state and retry table record zero
  calls and zero rows, including after a Held action is called repeatedly.
- **Allowed rows.** For each, the same spies record zero outside calls and zero outbox, push-state or retry rows. The RPC bodies and triggers are read at the
  reviewed commit. pgTAP on a disposable test database asserts no outbox row after each allowed RPC. The recorded actor is the fixture UUID and name.
- **Pricing.** E2 and E7 reject client-sent totals, overrides and markup, and keep the golden pricing gate green.
- **Registry and inventory.** A source scan fails when an exported server action is missing from the registry, a guard is not the first statement, a
  protected page lacks `force-dynamic`, or a render path (a `GET` or page render) writes. No file outside T4 to T6 paths imports a GHL serializer.
- **Flags.** Setting or clearing `OWNER_AUTH_ENABLED` or any other variable changes no state of any row.
- **Revocation and login.** A deep link redirects with a safe `next`, and an off-origin `next` is rejected. A profile set inactive denies the next request
  and leaves the other two enrolled. Sign-out then replay denies and serves no cached data.
- **pgTAP.** A `finance_staff` user cannot update, insert or delete any profile including their own, cannot read other profiles, and an owner can still
  manage profiles.

## 12. Deployment verification (G7)

After G6 and before any real record. A named executor independent of implementers and reviewers (proposed Claude Sonnet 5.5, Matt confirms) runs these under
Matt's approval of the scope. Reads only, except the per-person sign-in in step 4.
1. **Release identity.** A platform readback shows the live deployment is the reviewed commit. A catalog readback shows the migration as reviewed.
2. **Every address.** List the production domain, platform addresses, aliases and older deployments that respond. Record for each whether it runs guarded or
   older code. Any reachable open build is closed or protected before G8, which is a separate live change with its own go.
3. **Anonymous probes.** Plain GET or HEAD only, and only to a fixed list proven by T6 to write nothing on render: `/`, `/estimates`, `/jobs`, `/auth/sign-in`
   and the no-access page. Never a detail route (so never `/jobs/[jobNumber]` or `/estimates/[id]`), never the auth callback and never an action. Each guarded
   one returns a redirect or the no-access page and no data. Action denial is Replay from section 11, not Verified live.
4. **Sign-in, one person at a time.** Each of Matt, Dane and Jackson needs a separate go from Matt, because sign-in sends a login email and writes a session.
   There is no waiver for any of the three. Each reaches only the list pages, matches the private mapping, signs out, and a replay of the old cookie denies.
   A person who cannot sign in, or whose result does not match the mapping, is a failed leg. An ineligible live identity is tested only if one already
   exists, otherwise that leg is Pending and never inferred.
5. **Independent paths.** A read-only inventory, as counts and states, of unprocessed and dead-lettered outbox rows, scheduled jobs and the functions and
   crons that can write to GHL, Calendar or Slack.
6. **Config proof is behavioral.** A request that must deny and a request that must admit, never a listing of variable names.

G7 passes only if steps 1 to 6 pass for all three people. Results go to `docs/work/current-state.md` in the location vocabulary, with no identifiers. Any later
change to the build, migration or environment, other than entering data, voids the result and the checks repeat. A failed or missing check keeps G8 closed.

## 13. Pilot sequence

**In release 1, after G8.**
1. Matt confirms the pilot bid. It is fresh and unscheduled. Dane pauses booking that job manually, no existing manual Calendar event is adopted (if one
   exists, pick another bid), and no prior job record or Gusto project exists for it. Estimate 1431 is excluded.
2. Jackson builds it once in the app (E2) and once in Fillout. Compare total, person-hours and labor dollars. Label any variance from evidence and otherwise
   unknown. Fillout is never adopted automatically and no price moves.
3. One quote goes to the customer through the channel Matt chooses (section 8). Record the exact acceptance with who, when, version and price (E7). A status
   change alone is not acceptance.
4. Actuals and the payroll tie-out go into the register (section 7), signed off by any one of the three.

**Stops here until a G9 scheduling design passes.** Then:
5. A named executor, with Matt's grant for this one record, schedules once. Read back, read-only: the exact accepted version and accepted price, exactly one
   job, budget version 1 (person-hours, labor dollars, allowances and rates, crew, original dates) and both Calendar event ids (main and crew).
6. Only after that read back matches, staff create the Gusto project by hand and check the roster and coded shifts.

## 14. Hazards and rollback

- Deploying after the migration and before G5 applies denies everyone, which is the safe direction.
- Never roll back by redeploying the pre-restriction commit or promoting an older deployment. Both reopen the app.
- Nothing here relies on an environment variable change being instant. A hosting variable change reaches only new deployments, so a variable removal is a
  new deployment to verify by readback, and it is not a rollback by itself.
- Rollback, in order, and never automatic. (1) Set the affected profiles inactive. The guarded build reads the profile on every request, so confirm it with an
  actual denied request once G7 has shown this. (2) Redeploy the last known good restricted build, identified and reviewed before G6, and read back what is
  live. (3) With Matt's go, apply platform-level protection and confirm it by request. The owner of each step is named before G6, and G7 repeats after any
  rollback.
- The hard stops govern this app's web actions only. They do not stop queued outbox events, scheduled functions, writes made directly in other systems or
  older deployments. Section 12 step 5 inventories them, and G9 requires them blocked or proven inert.
- Rollback restricts access and removes no data. Reverting the role CHECK needs its own migration review, with no `finance_staff` row present.
- Matt may close the open production app at platform level before this ships. It is a live change with its own go and is not assumed here.

## 15. Questions for Matt

1. Who owns the restricted register, and where does it live?
2. Which fresh bid is the pilot bid?
3. Final GHL channel: Option A (one approved draft from the app) or Option B (manual in GHL)?
4. Approve the G2 inventory, and name who runs it and the later Supabase and Vercel steps. Where do the private results go?
5. Slack bot invitation to the crew channels before the first schedule, or accept a dead-lettered crew message on the first run?
6. Manual fallback if access cannot clear in time: keep real entry in the register, and keep Calendar and Gusto exactly as they are today.
