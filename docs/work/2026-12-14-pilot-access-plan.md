# Pilot access plan — secure the app, then run one fresh bid

**Status.** Proposed plan only, written December 14, 2026 against base `9fe7e9b31ef5751e9a4b3421290ca5e1bd1e982f`. It approves no code, migration,
provisioning, deploy, data entry or live action. Source paths are at that base. Uncommitted companion pages are described in words so this page stands
alone. Governing documents are the [model policy](../../CLAUDE.md#model-assignment-and-advisor-policy-matt-2026-12-14), the [agent
workflow](../development/agent-workflow.md), the [December roadmap](../2026-12-14-profitability-roadmap.md) and the [active
plan](../../BUILD_PLAN.md#30-day-implementation-plan). Matt's latest direction outranks all of them. Design references are the [Next.js authorization
guide](https://nextjs.org/docs/app/guides/authentication#authorization) and the [Supabase server-side auth
guide](https://supabase.com/docs/guides/auth/server-side/advanced-guide).

## Evidence classes

Every factual statement in this plan belongs to one class. Where a line could be read as more than its class, this page says so.

| Class | What it covers here | What it does not cover |
|---|---|---|
| **Verified live** (December 14, read-only, approved by Matt) | Anonymous HEAD requests to the jobs and estimates list pages were accepted. An active owner profile exists. | Which people hold Auth users or workforce profiles, their roles or active state, including Dane and Jackson. No sign-in as another user, no write and no action call was tried. No real-cost count exists. |
| **Recorded history** | Dated entries in `CLAUDE.md`, `BUILD_LOG.md` and `docs/work/current-state.md`, such as the August owner promotion, the August Calendar and dispatcher work and the Supabase Auth configuration. | It was not re-read live today and may have drifted. It never counts as a current check. |
| **Local source** | Files at base `9fe7e9b`. Its `web/` and `supabase/` trees are identical to `origin/main` (checked locally with `git diff`), and current-state records production as verified the same as origin. | Reading source is not observed behavior. The action-level findings in section 2 come from source review and were not exercised live. |
| **Proposal** | Everything from section 3 on, including the guard, the role, the variable names, the hold, the gates and the task plan. | None of it is built, reviewed or approved. |

## 1. Decisions, proposals and gates

**Decided by Matt today.**
- Matt, Dane and Jackson may each see full financial detail including payroll dollars and margins, enter and correct actual costs and revenue, and
  sign off labor-to-payroll reconciliation. Any one of the three may sign off.
- This grants no workforce account admin, no Gusto payroll operation, no external write, no staff invitation, no automatic margin publication and no
  wider AI access.
- The December 14 access check failed. No real costs enter the app until a new verification passes. The restricted interim record location and its
  owner are still to be named, so real data waits.
- Official workflow today stays manual. Dane or staff add the Calendar event and Gusto holds time and payroll with projects created by hand.
- Nothing decided or checked today establishes which Auth user or workforce profile any one person holds. This plan assumes neither that someone lacks
  an account nor that anyone needs a new invitation. The identity check in section 3 settles that first.

**Accepted direction, not a launch.** One fresh bid built in the app and compared with Fillout. One quote to the customer and the exact acceptance
recorded. The existing Schedule job form used once, only after access clears, and only after a separate go for its live side effects. A job that
already has a manual Calendar event is not adopted. Gusto setup and the payroll tie-out stay manual in the designated restricted record. No payroll
connector, no calculator change, no new financial formula.

**Proposed below, needing Matt's approval.** The identity check, the access model (section 3), the role migration, the side-effects hold (section 8), the
task plan, the model assignments and the pilot sequence.

**Approval gates, each separate and each bounded.** G1 this plan, which approves nothing live. G2 the read-only identity check (section 3). G3 migration
design and its dual review. G4 any account or profile assignment that G2 shows is needed (Matt only, and only for a gap G2 found). G5 migration apply.
G6 restricted deploy. G7 restricted-deployment verification (section 7). G8 first real data entry. G9 live side effects (GHL push, Calendar, Slack, stage
moves), a separate and later rollout (section 8). No gate implies another. An approval names its scope, its executor, the exact environment or record it
covers and an end condition, and it does not carry over to another record, environment or date. A gate that is unapproved, unclear or past its end
condition is closed, and a step that needs it does not run.

## 2. What the code does today (local source at base)

These rows come from reading source. None was exercised against production, and none shows who holds an account.

| Finding | Evidence at base |
|---|---|
| Owner auth is off unless `OWNER_AUTH_ENABLED` is exactly `true`, so a missing variable means open | `web/src/lib/workforce/authMode.ts:32` |
| The proxy returns early when the flag is off and its matcher excludes `/estimates` | `web/src/proxy.ts:27` and `web/src/proxy.ts:67` |
| `/jobs` layout and `/` skip every session check when the flag is off | `web/src/app/(app)/jobs/layout.tsx:25`, `web/src/app/(app)/page.tsx:21` |
| Estimate and job pages read through the service-role client with no session read | `web/src/lib/supabase/admin.ts`, `web/src/app/(app)/estimates/page.tsx`, `web/src/app/(app)/jobs/[jobNumber]/page.tsx` |
| Server actions trust a client-sent name checked against a fixed list of three | `web/src/lib/estimator.ts`, `web/src/app/(app)/estimates/actions.ts:81`, `web/src/app/(app)/jobs/actions.ts:72` |
| `pushEstimateAction` has no actor check at all | `web/src/app/(app)/estimates/actions.ts:280` |
| Roles are `pending`, `owner`, `foreman`. An owner can manage every profile through RLS | `supabase/migrations/20260818143000_workforce_auth_boundary.sql` |
| The sign-in page is invite-only (`shouldCreateUser` false) and the callback uses `verifyOtp` | `web/src/app/auth/sign-in/page.tsx`, `web/src/app/auth/confirm/route.ts` |
| `getWorkforceSession` already uses `getUser()` and a self-read of `workforce_profiles` | `web/src/lib/workforce/profile.ts:43` |
| Reading a job detail can insert a forecast snapshot row, so a read is not side-effect free | `web/src/lib/jobs/healthRepo.ts:702` |
| Ledger creates record only a name in `metadata.entered_by` and pass a null actor id | `web/src/lib/ledger/repo.ts:146`, `supabase/migrations/20260826150000_manual_ledger_rpcs.sql:85` |
| Pushed GHL opportunity fields include labor cost, overhead, profit and true margin | `web/src/lib/ghl/estimateFields.ts:39` to `web/src/lib/ghl/estimateFields.ts:44` |

## 3. Proposed access model (smallest defensible)

**Identity check first (gate G2).** Before the guard's variable, any profile assignment or any provisioning is settled, a named executor separate from
the implementers and reviewers (proposed Claude Sonnet 5.5, Matt confirms) runs one read-only check, approved by Matt for that scope. For each of the
three people it establishes whether an Auth user and a workforce profile already exist, which role and active state the profile carries, and whether the
existing active owner is the intended person. It also lists any other active profile so an unexpected identity cannot enter the allowlist. It only
reads. It creates no user, sends no invitation, changes no profile and signs in as nobody. Results go to Matt directly and, once he designates it, into
the restricted record. No email address, Auth id or other identifier from the check appears in this plan, in any repo file or in a review brief. Each
person is matched by what Matt confirms and never by a guess from a name or an address. Then a person who already has a user and a profile needs no
invitation, and the only open question is whether the profile's role and active state fit this model. A person who is missing, inactive or mismatched
becomes a G4 decision for Matt, taken only after the result is in. This plan assumes none of these outcomes.

**Identity.** Keep the existing invite-only magic link and the validated `getUser()` call. A signup setting is not permission. Turning self-signup off
in Supabase is a hygiene check and never the control.

**Eligibility needs all four.**
1. `getUser()` returns a verified Auth user. Never `getSession()` and never a cookie, email or display name.
2. The Auth user id is one of exactly three ids in a server-only variable, proposed name `FINANCE_PILOT_AUTH_IDS`. The ids come only from the verified G2
   result and never appear in the repo. A value that is absent, empty,
   malformed, has duplicates or does not hold exactly three valid ids denies everyone.
3. A `workforce_profiles` row exists for that id with `active` true.
4. Its role is `owner` (an existing active owner profile that G2 maps to one of the three people) or a new role `finance_staff` (proposed for the other
   two, per Matt's decision today, once G2 shows what each already has).

An unknown, inactive, unassigned or arbitrary staff user is denied. An existing owner who is not one of the three ids is denied. Foreman and pending
profiles are denied. Revocation is `active` false (effective on the next request because the profile is read fresh each time) or removing the id from
the variable (needs a redeploy).

**Why a new role.** Reusing `owner` would let Dane and Jackson administer every profile through `workforce_owner_all`. Reusing `foreman` or `pending`
would mislabel them and collide with their planned meaning. `finance_staff` is a typed, non-admin role. It needs a migration, so it carries its own
review (gate G3).

**Migration shape (proposal, unapplied).** Replace the role CHECK with `pending, owner, foreman, finance_staff`. Add no policy. The existing
`workforce_self_read` stays select-only, so a `finance_staff` user cannot update or insert their own row. A pgTAP file proves that and proves owner
management still works. Code that meets an unknown role already normalizes it to no profile (`normalizeWorkforceProfileRow`), which fails closed
before the migration is deployed.

**Single guard module** (proposed, `web/src/lib/access/financeAccess.ts`). Pure parsing plus a server function that returns `{ authUserId,
displayName, role }` or a typed denial (`unauthenticated`, `not_enrolled`, `inactive`, `misconfigured`). It ignores `OWNER_AUTH_ENABLED`. The old flag
and its dormant branches are deleted from protected surfaces, not set to a different value. No flag value reopens the app.

**Where it runs, independent of proxy and layout.**
- First statement of every `page.tsx` under `/estimates` and `/jobs`, before any data call (layouts do not re-render on every navigation, so they only
  add a second check).
- First statement of every exported function in every `"use server"` file, before arguments are read. That covers
  `web/src/app/(app)/estimates/actions.ts` and `web/src/app/(app)/jobs/actions.ts`. It includes drafts, bid economics and rates, revision, quote
  override, discount and acceptance, schedule, cancel, exceptions, ledger, forecast overrides, GHL prefill and contact search, link, push and retry,
  and stage moves.
- The estimate rates and scope-library reads in `new/page.tsx`, `revise/page.tsx` and `drafts/[id]/page.tsx`.
- The proxy matcher grows to `/estimates` for session refresh and the sign-in bounce only. It is a convenience and never the control.
- Pages that use `cookies()` stay dynamic and uncached. A static test asserts every protected page exports `dynamic = "force-dynamic"`.
- External-write actions (GHL push and retry, contact create and link, stage moves, Schedule job, cancel) also require a second server-only switch,
  proposed name `PILOT_LIVE_EFFECTS`. Absent or any value but the exact string `enabled` refuses them before any write or outbound call. This is a
  fail-closed check inside the guarded web build and one layer of gate G9. It does not stop queued events, independent workers, direct writes in other
  systems or older deployments, and it is not instant. Section 8 sets out what it covers and what it does not.

**Actor identity.** The guard supplies the actor. Client `estimatorName` arguments and the picker chip are removed from protected calls, with no
fallback to a picked name. RPCs that accept `p_actor` get the real Auth id and display name. Foreign keys to `auth.users` mean an enrolled user is
deactivated and never deleted. Older rows keep their legacy null ids and self-declared names and are labeled legacy, never backfilled. Ledger creates
still store a name only, so a stable id on those rows would need a reviewed RPC change. That gap stays open and listed, and the server-derived display
name is the interim record.

**Lockout and redirects.** Unauthenticated requests go to `/auth/sign-in` with a validated `next`. A signed-in but ineligible user goes to a static
page outside the gated tree (proposed `/auth/no-access`) with sign-out and no data. This avoids the redirect loop the current non-owner redirect to
`/estimates` would create. Denied actions return a fixed error and cause no write, no outbound call and no snapshot insert. `/` sends an eligible user
to `/jobs` and everyone else to sign-in. Logout clears the session and the next protected request denies.

**Left as is.** Edge functions, cron and webhooks keep their secret-based auth and are out of scope. Crew members have no app surface and none is
added. Trusted internal workers keep working in Calendar, Slack and Gusto as today, and neither the web guard nor the proposed hold governs them or the
edge-function workers (section 8). MFA and a staff admin screen are not implied.

## 4. Known gaps carried forward without new builds

- No revenue correction path exists. A mistaken revenue entry is offset with a credit or refund entry.
- No payroll sign-off screen exists. Sign-off lives in the restricted record once Matt names its location and owner.
- Retry safety covers the job number only. Check Calendar, Slack and GHL ids by hand after any retry. A resubmitted ledger entry can duplicate a
  charge or hours.
- BL-8 is open (recorded history). The Slack bot is not in the crew channels, so scheduling dead-letters its crew message with an alert.
- Who holds which Auth user and workforce profile is unknown beyond an active owner existing. G2 closes that gap before anything depends on it.
- Whether estimate, ledger and alert writes enqueue any outbound event has not been verified. Section 8 treats it as possible until the design review
  confirms otherwise.

## 5. Tasks

Contract first (T1 freezes the guard API, variable names, role name and denial codes), then lanes with disjoint paths. Each implementer needs a
different verifier. A design review by Claude Opus 5.5 and the independent Codex reviewer (GPT-6.3 Astra, High reasoning, Standard speed) happens
before any code, on this plan, with the same requirements and full SHAs (this base and the head commit that records the plan), blind to each other. Authentication and financial permissions and migrations are dual-review categories, so the same pair reviews the
change and every fix round.

| Task | Owner paths | Model and reason | Verifier | Runs with |
|---|---|---|---|---|
| T1 Contract. Guard types, env parsing, denial codes, role type, fixtures | `web/src/lib/access/` except tests, `web/src/lib/workforce/` | GPT-6.2 Sol, security-sensitive backend | Claude Sonnet 5.5 | First, alone |
| T2 Migration and pgTAP | one new file in `supabase/migrations/`, `supabase/tests/workforce_staff_role_test.sql` | GPT-6.2 Sol, migration | Claude Sonnet 5.5 | With T1 after the role name is frozen |
| T3 Shell and auth flow. Proxy, layouts, `/`, sign-in, no-access page, chip removal | `web/src/proxy.ts`, `web/src/lib/supabase/proxyDecision.ts`, `web/src/app/(app)/layout.tsx`, `web/src/app/(app)/page.tsx`, `web/src/app/(app)/jobs/layout.tsx`, `web/src/app/(app)/estimates/layout.tsx`, `web/src/app/(app)/EstimatorChip.tsx`, `web/src/app/auth/`, `web/src/lib/estimator.ts` (deleted only after T4 and T5 land) | Claude Sonnet 5.5, general and frontend | GPT-6.2 Sol | With T4 and T5 after T1 |
| T4 Estimate surface. Pages, actions, client call sites | `web/src/app/(app)/estimates/` except its layout | Claude Sonnet 5.5, many client edits | GPT-6.2 Sol | With T3 and T5 |
| T5 Jobs surface. Pages, actions, ledger, forecast, exceptions, schedule | `web/src/app/(app)/jobs/` except its layout, `web/src/lib/jobs/`, `web/src/lib/ledger/`, `web/src/lib/forecasts/` | GPT-6.2 Sol, financial and side-effect paths | Claude Sonnet 5.5 | With T3 and T4 |
| T6 Proof suites. Source inventory test and mocked-session suites | `web/src/lib/access/__tests__/` | Claude Sonnet 5.5 | GPT-6.2 Sol | After T3 to T5 |
| T7 Read-only check runbooks. Text for the identity check (G2) and the restricted-deployment verification (G7) | `docs/runbooks/` new page only | Claude Haiku 5.5 writes. A named executor (proposed Claude Sonnet 5.5, Matt confirms) runs each check only after its own gate is approved | GPT-6.2 Sol | With T6 |
| T8 Close. Current state, build log, release evidence | `docs/work/current-state.md`, `BUILD_LOG.md` | Claude Haiku 5.5, one writer | Claude Sonnet 5.5 | Last |

Scoped tests while siblings run. Each lane runs only its own directory (`cd web && npx vitest run <its path>` or the pgTAP file for T2). One
independent verifier runs the full suites once at the end, including the golden pricing gate (411 tests when last logged) so no quoted price or formula moves.
Commits use pathspecs and never `git add -A`. Advisors write nothing.

## 6. Acceptance proof

All proof uses mocked sessions and safe fixtures, with no real data and no live system. It proves the reviewed code and not the deployed environment, which
section 7 checks.
- **Denied sessions.** Anonymous, authenticated but not enrolled, enrolled with `active` false, enrolled with role `pending` or `foreman`, a
  non-listed owner, missing variable, two or four ids, duplicate ids, a malformed id, and a `getUser()` failure. For each, every page returns a
  redirect or the no-access page with zero repo or admin-client calls, and every exported server action returns the fixed denial with zero RPCs, zero
  GHL calls and zero snapshot inserts.
- **Allowed sessions.** Fixture identities, one with role `owner` and two with role `finance_staff`. They say nothing about live accounts. Each reads
  every protected page, performs one mocked write per action family, and the recorded actor carries the fixture id and display name.
- **Inventory test.** A source scan fails if any exported function in a `"use server"` file or any protected `page.tsx` lacks the guard as its first
  statement, or if a protected page lacks `force-dynamic`.
- **Flags and live switch.** Setting or clearing `OWNER_AUTH_ENABLED` changes nothing. With `PILOT_LIVE_EFFECTS` unset, every external-write action
  refuses and the mocked GHL, Calendar and Slack clients record zero calls. A refused action also leaves zero outbox rows, push-state rows, retry
  counters and pending markers. After the switch is set to `enabled`, nothing outbound happens until a new explicit action arrives, so a refused
  request is never replayed.
- **Login bounce and revocation.** A deep link redirects to sign-in with a safe `next` and an off-origin `next` is rejected. Flip `active` false in a
  fixture and the very next request denies. Logout then replay with the old cookie denies, and no cached data is served.
- **pgTAP.** A `finance_staff` user cannot update, insert or delete any profile including their own, cannot read other profiles, and an owner can
  still manage profiles.
- **Corrective actions.** A wrong cost is corrected through the existing correction path, a wrong revenue entry through an offsetting entry, and each
  leaves an audit row naming the true actor.

## 7. Restricted-deployment verification (gate G7)

Section 6 proves the reviewed code with mocks. It does not prove what is deployed. After the restricted deploy (G6) and before any real record (G8), a
named executor independent of the implementers and reviewers (proposed Claude Sonnet 5.5, Matt confirms) runs the checks below under Matt's approval of
this gate's scope. They are read-only.

1. **Release identity.** A platform readback shows the live production deployment is the reviewed commit, and a database catalog readback shows the
   migration is applied as reviewed.
2. **Every address that serves the app.** List the production domain, the platform's own deployment addresses and older deployments of the project that
   still respond. Record for each whether it runs guarded or older code. An older deployment can stay reachable at its own address unless platform
   protection covers it. Any reachable older open build must be closed or protected before G8, which is a separate live change needing its own go.
3. **Anonymous page probes.** Plain GET or HEAD requests to every protected page and to `/` return a redirect or the no-access page and no data. No
   request posts to a server action. Action denial is proven by the inventory test and the mocked suites at the reviewed commit, and is recorded as
   Replay and not as Verified live.
4. **Signed-in legs.** Only with identities Matt approves, in sessions that person or the executor runs under that approval. An eligible person reaches
   the pages. An ineligible signed-in identity lands on the no-access page, if an approved one exists. This step creates no user. If no ineligible
   identity is available, that leg is recorded as Pending and never inferred.
5. **Hold state.** The platform's variable listing shows the side-effects switch is absent or not `enabled` for the live deployment, and names the
   deployment the listing applies to. The check does not decrypt or copy values.
6. **Independent paths.** A read-only inventory, as counts and states, of unprocessed and dead-lettered outbox rows, active scheduled jobs and the edge
   functions that can write to GHL, Calendar or Slack. It feeds section 8.

G7 passes only if steps 1, 2, 3, 5 and 6 pass and step 4 passes or Matt accepts the recorded gap. Results go into `docs/work/current-state.md` in the
location vocabulary, with no identifiers. Any later change to the deployed build, the migration or the environment, other than entering data, voids the
result and the checks repeat. A failed or missing check keeps G8 closed.

## 8. Side-effects hold (proposed) and any later live rollout

`PILOT_LIVE_EFFECTS` is a server-only variable that the guarded server actions read in the build that contains it. It is a check inside that code and
nothing more. Setting it or leaving it unset does not:
- stop outbox events queued before the hold. A separately running dispatcher consumes them on its own schedule (recorded history: a five-minute cron,
  not re-read today), whatever the web variable says;
- stop other independently running workers, including the nightly crew digest, the Calendar watch endpoint and its maintenance job and the inbound sync
  paths. They authenticate with their own secrets and do not read the web variable;
- stop writes made directly in GHL, Calendar, Slack, Stripe, Gusto, Airtable or Fillout by staff, by those systems' own workflows or by their automatic
  updates;
- reach older deployments, or even the current deployment, before a new deployment carries it. A hosting variable change normally applies only to new
  deployments, so nothing here assumes it is instant.

Until the restricted build is deployed and G7 passes, today's open app can already trigger every action the hold would later refuse. The hold is one
layer and is no mitigation for today's exposure. These requirements keep it fail closed:
1. **Refuse before any write.** A refused action returns a fixed error before it reads arguments, calls an RPC, writes an outbox row, a push-state row,
   a retry counter or a pending marker, or makes any outbound call. Nothing is stored that a later enable could replay.
2. **Enabling executes nothing.** Turning the switch on only permits a new explicit action by a signed-in eligible person. A refused or held request
   is never retried automatically, and the switch never releases a stored held item.
3. **Inventory before real data.** G7 step 6 lists queued, in-flight and dead-lettered items and active workers. Anything that could act on a real
   record is dispositioned individually by Matt (let it run, cancel it or leave it held). Each item is referred to by a reference kept in the
   restricted record and not in the repo. Resuming a held item needs a new approval that names that item.
4. **Data entry check.** The design review confirms from source whether estimate, ledger and alert writes enqueue any outbound event. This plan has not
   verified that, so until it is verified a G8 entry is treated as possibly triggering one.
5. **Approvals stay bounded.** Each live effect has its own G9 approval naming the target system, the exact record, the executor, the readbacks and an
   end condition. It covers that one use. Matt's go for one record is not a go for the next.
6. **Any later live rollout is separate.** G1 through G8 approve no live effect, and G8 data entry is not a live rollout. Turning effects on, in the
   pilot or later, is a G9 change with its own plan, approvals, readbacks and rollback.

## 9. Pilot sequence after access clears

1. Matt confirms the pilot bid. Fresh and unscheduled is preferred.
2. With G8, build it once in the app and once in Fillout for the same job. Compare total, person-hours and labor dollars. Label any variance from evidence and
   otherwise unknown. Fillout is never adopted automatically and no price moves.
3. Send one quote to the customer from one system. Record the exact acceptance with who, when, version and price. A status change alone is not
   acceptance.
4. Before the live go, a named executor does read-only checks. Who in GHL can see the economics custom fields above. Who is on the main Calendar. That
   crew Calendar events and the crew Slack text carry no pricing. Whether the bid already has a manual Calendar event. If it does, Matt and Dane make
   a duplicate-safe decision first.
5. Only under G9, after the section 8 inventory and with Matt's separate go for this record, a new deployment carries `PILOT_LIVE_EFFECTS`, verified
   by readback and never assumed instant. Run the Schedule job form once. Match the Calendar, Slack and GHL ids it creates, and never retry without
   comparing them. Never invent a job number. Afterwards a further deployment returns the hold, verified the same way. This plan's approval covers
   none of it.
6. Set up the Gusto project by hand, check the roster and coded shifts, and reconcile and sign off in the designated restricted record. Any of the
   three may sign off.

## 10. Hazards and rollback

- Deploying after the migration and before the G2 and G4 outcomes are applied denies everyone, which is the safe direction.
- Never roll back by redeploying `9fe7e9b` or promoting an older Vercel deployment, because both reopen the app.
- No rollback step relies on an environment variable change being instant. A hosting variable change reaches only new deployments, so removing
  `FINANCE_PILOT_AUTH_IDS` or the switch is a new deployment to verify by readback and is not a rollback by itself.
- Rollback paths, in order. (1) Set the affected profiles inactive. The guard reads the profile on every request, so this should deny on the next
  request to the guarded build. The executor confirms it with an actual denied request, after G7 has shown the build reads the profile fresh.
  (2) Redeploy the last known good restricted build, identified and reviewed before G6, and read back what is live. (3) With Matt's go, apply
  platform-level protection to the project and confirm it by request. The owner of each path is named before G6. After any rollback the G7 checks repeat.
- Rollback restricts access and does not remove data entered after G8. That data stays in the database and the restricted record. Reverting the role
  CHECK needs its own migration review, and no `finance_staff` row may exist when it runs.
- Removing the picker touches many client call sites, so T4 verification covers every action call path.
- Interim platform-level closure of the open production app before this ships is an option for Matt. It is a live change needing its own go and is not
  assumed here.

## 11. Remaining questions for Matt

1. Who owns the restricted record, and where does it live?
2. Which fresh bid is the pilot bid, and from which system does its quote go out?
3. Approve the read-only identity check (G2), who runs it as the named executor, and where its results go. Any gap it finds is a separate decision for
   you (G4), and no invitation is assumed. Who runs the later Supabase and Vercel steps as the named executor?
4. Is a stable Auth id on ledger entries needed for the pilot, or is the server-derived display name enough?
5. Should the Slack bot be invited to the crew channels before the first schedule, or should the first run accept a dead-lettered crew message?
6. Manual fallback if access cannot clear in time. Keep real entry in the restricted record and keep Calendar and Gusto exactly as they are today.
