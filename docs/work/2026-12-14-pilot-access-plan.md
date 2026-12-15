# Pilot access plan — restrict the app to three people, then run one fresh bid

**Status.** Proposal only, December 14, 2026. Source is read at base `ec084986930c0eedcd846d3a7f65ce8e8b6d1b02`. Its `web/` and `supabase/` trees match
`9fe7e9b31ef5751e9a4b3421290ca5e1bd1e982f` (checked locally with `git diff`). This plan approves no build, migration, provisioning, deploy, data entry or live
action. Governing documents are the [model policy](../../CLAUDE.md#model-assignment-and-advisor-policy-matt-2026-12-14), the [agent
workflow](../development/agent-workflow.md), the [December roadmap](../2026-12-14-profitability-roadmap.md) and the [active
plan](../../BUILD_PLAN.md#30-day-implementation-plan). Matt's latest direction outranks all of them.

## 1. Scope and closed states

**Release 1 (this plan): access only.** Restrict the app to Matt, Dane and Jackson. Enable only operations proven to be local database work whose actor
can be persisted as the verified Auth user. Hard-stop everything else in code. No deployment has a switch that turns a held operation on. Release 1 ends
when one named bid has its one G8-authorized local new estimate and Jackson's required comparable Fillout check, confirmed by a scope readback (section
13). It includes no customer quote, presentation, acceptance, booking, job number, actuals or payroll.

**Later, separately gated (G9).** A separately designed, dual-reviewed and authorized later handoff: customer quote, presentation, acceptance, booking, job
number, Calendar, Slack, GHL writes and stage moves, actuals and the payroll reconciliation. Each needs its own design, dual review and Matt's go (section 8).
Nothing in release 1 implies or pre-authorizes any of it.

**Unchanged.** Existing live workflows and manual staff operations. This plan edits none of them and treats none as proof of safety. The pilot never delays
or changes normal staff work. Today Dane or staff add the Calendar event by hand on their normal timeline. Gusto holds time and payroll with projects
created by hand. Fillout and Airtable keep running. GHL issues customer invoices through Stripe. No payroll connector, no calculator change, no new
formula, no new markup rule, no quoted price moves. No AI agent gets app access, credentials, service keys or any financial authority.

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
  and sign off labor-to-payroll reconciliation. Any one of the three may sign off. Holding a right does not open a function: each right is exercised only
  through a function that section 6 or the register (section 7) has opened, and in release 1 none of the actuals or reconciliation functions is open.
- Official workflow stays manual until a gate says otherwise. The first real records in the app are the G8 drafts (saved explicitly) and the one local
  new estimate, all for the single bid G8 names. No real draft exists before G8. Each G8 authorization covers one named bid only. Every row keeps the one
  creation provenance of the authorization that created it. A later authorization makes only the transitions it names on the rows it names, and those
  transitions are attributed to it while each row's creator and history stay unchanged. Every other row and transition from an earlier authorization is
  retained history and never current work of a later one (sections 12 and 13). Real costs, revenue and payroll enter nothing before the G9 handoff opens
  them.
- Nothing decided or checked establishes who holds an Auth user or workforce profile. The identity inventory (G2) settles that first.

| Authority | Who holds it in release 1 | Notes |
|---|---|---|
| **Financial.** See all detail, enter and correct costs and revenue, sign off payroll reconciliation | Matt, Dane, Jackson, equally | Viewing opens with access. Entry, correction and sign-off run in the restricted register (section 7) once G9 opens it. The app's own writes open only as section 6 allows. |
| **Estimating input.** Enter the estimate's inputs, including a markup percent, when creating a new estimate | Matt, Dane, Jackson, equally | Markup is accepted only as the existing server validation allows (section 4). The unmodified calculator computes the price from the inputs. No new markup rule. |
| **Pricing.** Change a price after it is computed: quote override, discount, revision, direct status change | Nobody | Choosing a markup for a new estimate is an input, not a price change. Acceptance, when G9 opens it, records the server-computed price and version. |
| **AI agents.** Any app, data or financial authority | Nobody | No agent receives access, credentials or service keys under this plan. |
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
| Create recomputes server-side with the golden-tested calculator and server-loaded rates, then stores the rate snapshot. A client quoted price is accepted when an override reason accompanies it. Line prices must sum to the quoted price or the calculated total to within one cent | `web/src/lib/estimates/repo.ts:214`, `:216`, `:244` to `:255` |
| Markup is accepted as any finite number of zero or more. The 15% floor is a warning in the builder, not a server rule | `web/src/lib/estimates/validate.ts:137`, `web/src/app/(app)/estimates/_components/StickyTotalBar.tsx:53` |
| Drafts record a name only (`created_by_name`), on save and on discard | `supabase/migrations/20260903120000_estimate_redesign_schema.sql:401`, `web/src/lib/estimates/drafts.ts:163`, `:294` |
| A draft is written only by an explicit Save as draft. There is no autosave. Promotion is a separate best-effort call after the estimate is created, and the draft id is optional, so a create can proceed without it and a failed promotion leaves a live draft | `web/src/app/(app)/estimates/actions.ts:107` to `:121`, `:142`, `:170`, `:197` |
| Presentation writes the table directly with `presented_via` fixed to `ghl`, a name only and `selected_identity` assurance. Acceptance has an Auth id column, but the app sends `selected_identity` | `web/src/lib/estimates/commercialLifecycle.ts:546` to `:551`, `:697`, `supabase/migrations/20260819161000_estimate_commercial_lifecycle.sql:89` |
| Resolving an alert is a direct table update by id with no check of the alert's kind and no actor id (`resolved_by` is never set) | `web/src/lib/jobs/alertActions.ts:93` to `:118` |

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
`workforce_owner_all`. The role migration replaces the role CHECK and adds no policy, so `workforce_self_read` stays select-only. Until it is deployed, code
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
fallback, and no protected action takes an actor id or name as an argument, so a client cannot supply or forge one. An existing path is enabled only where
its write persists that UUID with `authenticated` assurance. Today several cannot (section 4), so persistence is planned, not assumed:
- **Schema (T2, applied at G4).** Nullable actor UUID columns referencing `auth.users`, plus an assurance column where none exists, on drafts (created,
  last saved, discarded and promoted by) and presentations (presented by). A SQL CHECK on each table requires a non-null UUID whenever assurance is
  `authenticated`, so no new row can claim it without one. A guard trigger on each table accepts an actor value only from the T2 RPC's verified actor for
  its own transaction, the same rule as the paired columns below, so a payload or direct table write cannot claim one. The creator, discard, promotion and
  presentation actors are immutable once set. Last saved by is a separate column that only a verified save updates, and it never overwrites the creator.
  Each verified save also advances the draft's save stamp. Existing rows are untouched.
- **Transition record (T2, applied at G4).** A new append-only table (proposed `estimate_draft_transitions`) receives exactly one row from the T2 RPC in
  the same transaction as every draft create, save, discard and promotion. Each row carries the draft id, the transition kind, the verified actor UUID with
  `authenticated` assurance and the name at the time, the draft's save stamp and state before and after, the request key, and for a promotion the
  resulting estimate id. It has no update or delete path, and a direct table write refuses by the same guard rule as the actor columns. This table is the
  durable transactional proof of every draft write. Matt's private record of each G8 authorization is the independent human evidence of what was
  authorized, with the contents the creation rule below sets. Neither stands in for the other. Every repeat G7 and scope readback reconciles one against
  the other (section 12), so a lost reply is recovered from both records and never by guessing or by rewriting history.
- **Paired assurance for E2 and J4 (T2, applied at G4).** Two existing actor columns get an explicit, durable assurance column beside them:
  `estimates.created_by` with proposed `created_by_assurance`, and `job_alerts.resolved_by` with proposed `resolved_by_assurance`. Each is nullable and
  accepts only `authenticated`. Null marks a legacy row. A CHECK requires a non-null actor whenever assurance is `authenticated`, and on alerts also a
  non-null `resolved_at`. Every existing row already satisfies it, so nothing is backfilled or rewritten. The legal null states stay legal: an estimate with
  no `created_by`, the one legacy estimate with a real `created_by` and no assurance, an open alert, and an alert resolved with no actor by the existing
  Calendar exception RPC. A guard trigger on each table refuses a new non-null actor or assurance unless the assurance is `authenticated` and the actor equals
  the verified actor the T2 RPC set for its own transaction. So neither a caller-supplied `created_by` (today's create RPC reads one from its payload) nor a
  direct table write from the app can claim either column. The estimate immutability trigger is extended by CREATE OR REPLACE from its latest definition.
  It explicitly enumerates and watches `created_by`, `created_by_assurance` and the four stored original-request columns (request key, draft binding
  including its no-draft marker, submitted stamp and input digest), and keeps every existing watched column. Any change to one of them refuses, including
  setting a null value on a legacy row, so legacy rows stay unchanged. The four mutable columns (`status`, `quoted_price`, `quote_override_reason`,
  `job_number`) stay mutable. On alerts the
  guard also refuses any change to `resolved_at`, `resolved_by` or `resolved_by_assurance` once the row is resolved. No pricing column, formula or rate is
  touched.
- **RPCs (T2).** Every write the pilot may open runs through a service-role-only RPC that takes the actor UUID. EXECUTE stays revoked from `public`, `anon`
  and `authenticated`. Inside the transaction the RPC rejects a UUID that is not an active `owner` or `finance_staff` profile. This covers E1 save and
  discard, E2 create including draft promotion, and the lifecycle and alert writes if a later reviewed change opens them (E7 in G9, J4 after release 1).
  Presentation moves from a direct table write to an RPC. E2 create writes `created_by` and `created_by_assurance` from that verified UUID only, and refuses
  a payload that carries `created_by`. J4's RPC writes `resolved_by` and `resolved_by_assurance` the same way. The display name is still stored beside the
  UUID as the name at the time of writing.
- **Promotion is part of E2, in one T2 transaction.** The new-estimate form carries one client-generated request key from first render (no write on
  render). A resumed draft supplies the key stored on it. Save as draft persists the key on the draft, unique. E2 stores the key on the estimate, unique,
  with the original request beside it. That is the draft binding (the draft id, or an explicit marker that no draft was bound), the draft save stamp the
  form submitted when a draft was bound, and a canonical digest of the caller-supplied creation inputs after deterministic normalization and validation.
  The digest covers those inputs only, never rates, scope library values, other mutable server reference data or computed outputs, so a later rate or
  library change cannot alter it. Save, discard and create on one key are serialized by one lock on the key itself, taken first in each transaction,
  even when no draft exists for the key yet. After the lock each transaction re-reads the key's binding and decides as follows.
  - *Exact replay.* If an estimate already carries the key, E2 still requires fresh eligibility from the guard and from the RPC's own check. It then
    compares the request with the stored original. The draft binding (including its explicit absence), the submitted stamp and the input digest must match
    exactly, and the verified actor must be the original actor. Then it returns the stored estimate and writes nothing. It never recomputes, never reads
    today's rates or scope library and never treats the draft's promoted state as a refusal, because that state is this same request's result. So a lost
    response recovers by
    an exact retry while the authorization that made it is still open.
  - *Conflicting use.* The same key with any other binding, stamp, digest or actor refuses with zero writes. A different eligible user is refused even
    with an otherwise exact request, because the database cannot see which people an authorization names. Any eligible user may still read the stored
    estimate through the ordinary read pages (R1), which rest on the access guard alone and need no G8 naming. Such a read is neither an E2 call nor a
    read-only completion, and the original actor stays on record.
  - *Bound draft.* If the key is bound to a draft and no estimate carries it, E2 requires that draft id, locks the draft and refuses unless the draft is
    live (not discarded, not promoted, no GHL identity in its payload) and its save stamp equals the one the form submitted.
  - *Unbound.* A draft id not bound to the key refuses. An unbound key with no draft id is a genuine fresh create.
  - A fresh or bound create writes the estimate from the server calculation and, for a draft, marks it promoted with the estimate id and the verified
    actor and writes its promotion transition row, all in the same transaction. A fresh create stores the no-draft marker and no stamp and writes no
    draft or transition row. Unique constraints on the estimate's request key and on the draft's
    promoted estimate back the lock, so concurrent submits produce at most one estimate. The loser then follows the same rules. It receives the stored
    result only for an exact replay and otherwise refuses with zero writes. No separate promotion call exists, and today's best-effort `markDraftPromoted`
    call is removed. No generic recovery write exists either. Recovery is an exact replay, a read, or a new authorization.
- **Save rules (E1).** A save takes the request key and the save stamp the form loaded, or an explicit marker that the form loaded no draft. Under the key
  lock it refuses with zero writes when an estimate already carries the key, when the draft is discarded or promoted, or when the loaded stamp or its
  absence does not match the draft as it now stands. A save that finds no draft for the key creates one, records its creator and writes the create
  transition. So a save before a create binds the key and a later create without that draft id refuses, a create before a save leaves the save refused,
  and a stale form refuses whichever call it makes. Every discard entry point (the form, the estimates list `DraftDiscardButton` and the
  unparseable-draft fallback `DiscardDraftButton`) submits the draft id with the draft's stored request key and the save stamp it rendered, both read
  server-side from the trusted draft row's own columns and never from its payload, so an unparseable payload still yields them. Discard takes the same
  key lock, re-reads the draft inside the write and refuses with zero writes unless the draft is live, bound to that key and still at the submitted
  stamp. A missing key or stamp refuses with zero writes, and no entry point refetches a newer stamp to replace the one it rendered. So a stale discard
  after a newer save, from any entry point, leaves the draft and the transition record unchanged.
- **What code enforces and what people enforce.** Code enforces at most one estimate per request key and per draft, exact-match replay, the save stamp
  chain and a transition row for every draft write, and it refuses a discarded, promoted, GHL-linked, stale or unbound draft. It cannot tell one bid or one
  authorization from another, so it cannot stop a person from starting a second fresh form for the same bid. The G8 authorization, its pre-work evidence
  and its scope readback enforce one bid, the named transitions and at most one E2 per bid (sections 12 and 13), and an extra row or transition stops the
  pilot.
- **Proof of one authorized creation (the single rule for every scope readback, repeat G7 and completion).** Before an authorization's first write its
  pre-work evidence records only what is knowable without the app. That is the bid's identifying details, the permitted actor, the allowed scope with
  its operations, the time window, and the baselines of rows that already exist, which for a resumed draft are its id, its stored request key and its
  save stamp. It never requires a browser-generated key, an input digest or the id of a row not yet written. Afterwards the readback reconciles each
  persisted key, each new id and each transition separately, from the immutable stored request on the estimate or from the durable draft row and its
  transition rows, to exactly one allowance of that authorization (bid details, actor, scope, window and baseline). A lost response is reconciled the
  same way. A row's creation provenance never changes, and a resumed draft keeps its key. A promoted estimate, its draft and every transition of that
  draft carry the same key, and a direct estimate has no transition. A key from a form that was reloaded or left without a save or create leaves no
  stored row, so there is nothing to reconcile for it. One authorization may allow more than one draft for its bid, each with its own key, and each
  reconciles on its own. Across all keys, resumes and any read-only completion the bid still has at most one E2. An E2 is proven in only one of two
  ways, each also matching that independent authorization evidence.
  - *Fresh direct E2.* The immutable authenticated estimate alone, carrying its stored key, the verified actor with `authenticated` assurance, the
    no-draft marker, no submitted stamp, its stored input digest, stored inputs that match the bid's details and a creation time inside the window. It
    has no draft and no transition, and none is required.
  - *Promoted E2.* The same estimate values, except that it carries the original binding to a draft that reconciles to the same authorization (one it
    created, or for a resume one it names) and the submitted stamp in place of the marker and the absent stamp, plus that draft's verified promotion
    transition naming the estimate, whose actor is the estimate's creator, whose before-stamp is the submitted stamp and whose key is the estimate's key
    and the draft's key.
  Evidence that is ambiguous, extra, contradictory or missing proves nothing. The readback stops and Matt decides. An exact retry, a partial draft resume
  and a read-only completion stay distinct (section 13).
- **History.** Older rows keep their legacy values (`selected_identity`, a name, or null, and null assurance on estimates and alerts) and are labeled
  legacy, never backfilled or rewritten. A draft's creator and creation provenance never change. Later saves and its promotion add transition rows and set
  only last saved by, the save stamp and the promotion columns. A discarded draft is soft-deleted and keeps its durable who-and-when record.
- An action whose write cannot yet persist the verified UUID stays Held, whatever its row in section 6 says. This work adds attribution and predicates
  only. It changes no pricing input, formula, rate or financial calculation.

An enrolled user is deactivated and never deleted, because of foreign keys to `auth.users`.

**Outside the guard, by design.** Sign-in, the auth callback, sign-out and a static no-access page carry no business data and are reachable by anyone.
Staff admin (profiles, invitations) is done by Matt in Supabase, outside the app. Bootstrap and Auth setup are likewise outside. Sign-out clears the session
and the next protected request denies. A signed-in ineligible user lands on the no-access page, never a redirect loop. Supabase Auth traffic (login email,
session and token refresh, last-sign-in stamp) is not a business effect, but it is a send or a write, so each use during verification needs its own go
(section 12).

**Left as is.** Edge functions, cron and webhooks keep their secret-based auth and are out of scope. Crew members have no app surface. MFA and a staff
admin screen are not implied.

## 6. Actions, effects and states in release 1

**Order inside every action.** Each step runs only after the one before it passes.
1. **Guard.** Authenticate and authorize (section 5). A denied session gets the guard's denial and nothing else runs.
2. **Unconditional Held or Denied.** A row that is Held or Denied for every input returns its fixed denial as the next statement, before it reads arguments
   or touches any domain data.
3. **Conditional rows only.** Validate identifiers and inputs strictly. A malformed or unknown identifier returns a fixed denial. Then classify the target
   from trusted, side-effect-free reads of the authoritative tables (for example: does a GHL identity link, push state or job exist; what kind of alert this
   is). A page or client value never classifies.
4. **Atomic write.** The RPC re-checks the same predicates inside its write transaction, under a row lock or a constraint, so a concurrent write that changes
   the classification (a link or job appearing, an alert resolved or changed) makes the write refuse. The read in step 3 is advisory. The write's own
   predicate decides, so there is no check-then-act gap.

A refusal at any step makes no domain write, outbox row, push-state row, retry counter, pending marker or outside call, and stores nothing, so nothing can
replay later. A mixed action (local leg plus outside leg) is Held as a whole. A registry in code lists every exported server action with its state, and an
unregistered action is Held. No environment variable, flag or setting turns any Held row on in any deployment. Effects below are read from source and are
treated as possible until proven otherwise.

| # | Operation | Effect | State | Condition |
|---|---|---|---|---|
| R1 | Read estimate and job list and detail pages, rates, scope library | Database reads | **Allowed** | No write on render. Ordinary reads rest on the guard alone, need no G8 naming and are never an E2 call or a read-only completion. Job detail is **Held** until T5 removes the snapshot write from the render path. A page that calls an outside system at render is Held. |
| E1 | Save as draft (explicit) and discard a draft | Local drafts table | **Allowed** in code once G4's attribution change persists the verified UUID (section 5), otherwise **Held**. Real use only under G8, for its single named bid, and otherwise held | The new-estimate form is available with its GHL prefill and search branches Held (E4). Promotion belongs to E2. Before G8 nobody enters real data in the form. A draft is written only by an explicit Save as draft. Autosave does not exist, is not in scope, and if added later needs its own review. Each save and discard, from every entry point including the list and unparseable-draft discard buttons, is stamp-checked, serialized with create under the request key lock and recorded as a transition (section 5). On a resumed draft only the saves the resume authorization names are current work. The app cannot tell one bid from another, so the G8 scope is enforced by the G8 authorization and checked by the G8 scope readback (section 13), not by a code switch. |
| E2 | Create estimate, including draft promotion, with no GHL identity | Local rows and audit | **Allowed** in code once T2's RPC persists `created_by` as the verified UUID and `created_by_assurance` as `authenticated`, proven by pgTAP (section 11) and the catalog readback (section 12), otherwise **Held**. Real use only under G8: one estimate, for its single named bid | Create and promotion are one T2 transaction bound to the form's request key (section 5), with at most one estimate per key and per draft. A discarded, promoted, GHL-linked, stale or unbound draft refuses inside the write. An exact replay by the original actor returns the stored estimate with no recomputation and no writes, and any other use of the key refuses with zero writes. A read-only completion (section 13) makes no E2 call. The server recomputes total, labor hours, labor dollars and the stored rate snapshot with the unmodified calculator and server-loaded rates. Markup is an input, accepted exactly as the existing validation allows (section 4), with no new rule. A non-null quoted price or override reason is refused, not ignored. Line prices are accepted only as a split of the server total, under the existing one-cent check, and never set or move the total. A draft payload is never trusted for price. |
| E3 | Create estimate with a GHL identity (GHL-first) | Links to GHL, may move a stage | **Held** | G9 |
| E4 | New-estimate GHL prefill and contact search | Reads live GHL data | **Held** | G9. The form works without them. |
| E5 | Link, create contact or create opportunity | Writes GHL | **Held** | G9 |
| E6 | Push estimate to GHL, and any retry | Writes GHL. Payload carries margin, overhead, labor and markup (section 4) | **Held** | G9, and only with the payload in section 8 |
| E7 | Present, record acceptance, reverse acceptance | Unlinked: local. Linked: follow-on GHL stage move | **Held** throughout release 1 | Opens only in the G9 handoff (section 8), and then only by the unlinked route: an estimate with no GHL identity link, no push state and no job, re-checked inside the write. Presentation needs proof of the customer quote actually delivered. Acceptance needs a valid presentation of the same version and stores the server-computed price and version, never a client value. The linked route stays Held pending its own distinct G9 scope. Nothing in release 1 pre-authorizes acceptance. |
| E8 | Revise (new version) | Reprices | **Denied** | Pricing authority |
| E9 | Direct status update | Bypasses the lifecycle | **Denied** | Pricing authority |
| E10 | Quote override or discount | Reprices | **Denied** | Pricing authority |
| J1 | Schedule job | Mints a job and budget, queues Calendar (main and crew), Slack and GHL | **Held** | G9 |
| J2 | Cancel scheduled job | Queues Calendar deletion and GHL stage move | **Held** | G9 |
| J3 | Resolve schedule exception, including dismiss | Can queue Calendar recreation or Slack | **Held** | G9 |
| J4 | Resolve a job alert | Local for a category overrun alert, which sends no Slack. Today any alert by id, with no actor id | **Held** throughout release 1 for every alert kind, whatever proof is recorded | G8 covers E1 and E2 only. No G7, G8, readback or recovery step writes or resolves any alert. A later reviewed change and Matt's go may open the local category overrun kind only, through T2's RPC, which resolves only an open alert whose fingerprint is a category overrun, checked inside the write, and sets `resolved_by` to the verified UUID and `resolved_by_assurance` to `authenticated`. Its pgTAP proof (section 11) is a future-design test and opens nothing in release 1. Calendar-watch, exception and every other alert stay Held. |
| J5 | Create or correct a cost entry | Reconciliation, and a closed job can queue a reconciliation Slack message. Attribution is a name only | **Held** | An open-job entry may open only through a reviewed change that persists the verified Auth id and proves no outside effect. A closed-job entry stays Held until G9. |
| J6 | Create a revenue entry | Name-only attribution. No correction path | **Denied** | Opens only by a later reviewed type-preserving correction linked to the original, with reason, time and verified actor. Refunds and credits are not a substitute for correcting a payment record. |
| J7 | Forecast override | Local append-only | **Denied** | Not needed for the pilot |

**Excluded from the pilot.** Any existing estimate whose quoted price differs from its calculated total (a legacy override), any record changed by a
direct status update, a revision or a discount, any estimate whose price came from a draft payload or from line prices rather than the server calculation,
and estimate 1431 and other test records. None of these can be the pilot bid or pass through E7 when G9 opens it.

## 7. Interim restricted register

Until J5 and J6 open, actuals live in one designated restricted register for the three people only. Its owner and location are named by Matt. Release 1
puts nothing in it. **No real data enters it until he names them and the G9 handoff reaches worked shifts** (section 8). It carries:
- **Attributable entries.** Each entry names who, when, the amount, the job and the evidence. Corrections are dated amendments, never overwrites.
- **Complete paid time.** All paid time reconciles to the pay period, including split shifts, non-job time, uncoded time and time coded to other jobs. Payroll
  dollars reconcile to the period total.
- **Sign-off.** Any one of the three signs. An unresolved item or an uncited correction blocks sign-off. A later correction reopens the period and needs a
  new sign-off. Signing off is not a payroll operation.
- No new formula. The register uses the existing rates and definitions.

## 8. Later live effects (G9): requirements before any design can pass

G9 is a separate, later design with its own dual review and Matt's go. Each effect class (quote, presentation and acceptance, booking, GHL, Calendar, Slack,
stage move, actuals) is gated on its own. Retry safety of the permanent job number covers the job number and nothing else.

**Handoff order. Each step needs the one before it, and a mismatch at any step stops the handoff with no repricing.**
1. **Bid.** A fresh bid that no one has quoted, booked or scheduled outside the pilot, with an E2 version that matches the calculator exactly. That version,
   its total and its scope are frozen as the original. The release 1 bid qualifies only if it still meets all of this at the G9 grant. Otherwise choose a
   new eligible bid, whose E2 estimate and Fillout comparison need their own authorization exactly as G8 did.
2. **Quote.** One quote goes to the customer through the single channel Matt approves later, before any presentation is recorded.
3. **Presentation, then acceptance (E7, unlinked route).** Read back what was actually delivered and what the customer accepted. Total, version and scope
   must exactly match the frozen original. Any difference stops: no presentation or acceptance is recorded, nothing is repriced, and Matt decides.
4. **Booking.** A separate booking grant, used once (J1), issued only after exclusive scheduling responsibility is verified (below). Read back, read-only:
   exactly one job, budget version 1 (person-hours, labor dollars, allowances and rates), crew, dates and both Calendar event ids (main and crew). The same
   read back confirms each of these exactly: `jobs.original_estimate_id` and `job_budget_versions.source_estimate_id` for version 1 each equal the accepted
   estimate's UUID, and `jobs.estimate_value` and budget version 1 `approved_revenue` each equal the accepted price recorded at acceptance. Any wrong or
   missing value stops the handoff before step 5.
5. **Gusto project.** Only after every check in that read back matches, a designated person creates the job's Gusto project by hand before any shift.
6. **Worked shifts and actuals.** Crews clock to the project. Actuals go into the register (section 7) or a J5/J6 path that has opened.
7. **Payroll reconciliation.** Once the payroll evidence exists, reconcile all paid hours and dollars for the period (section 7). Any one of the three signs
   off. A later correction reopens it.

**No race with normal operations.** Dane books on his normal timeline whether or not the pilot is ready. A job booked by hand, or already booked, leaves the
app scheduling trial for good and is never also scheduled in the app. The pilot never schedules a job twice, never delays or changes a customer's work and
creates no new authority. The booking RPC refuses inside its write if a job already exists for that estimate family, but that covers app records only. A
booking made by hand in Google Calendar or any other channel leaves no app record, and no app lock or check controls the Google Calendar UI. So neither the
RPC, nor the booking grant, nor a confirmation at the moment of use prevents a race by itself. G9 needs its own separate design, dual review and Matt's go
for exclusive scheduling responsibility, for this one bid only:
- **Before the grant.** One identified booking owner holds clear, exclusive control of booking this job. Every manual scheduler and every competing booking
  channel for it acknowledges that exclusivity, and the acknowledgement is recorded and verified before the grant issues. It covers the whole span from the
  grant through asynchronous Calendar delivery, confirmation and any uncertain-result recovery. Nobody books this job by hand during that span.
- **Where exclusivity cannot be held** without changing or delaying ordinary work, the job is excluded before any scheduling action. Dane books it by hand
  as normal, any unused grant is cancelled and the job leaves the app trial for good. This is the only manual fallback, and it applies only before commit.
- **After commit.** If an actual conflict appears or exclusivity is lost after the booking commits, stop all further effects and retries. Reconcile the
  existing booking or bookings by read back with Matt. Delete nothing, duplicate nothing and create no Gusto project. No new manual booking or other
  fallback runs until that read back establishes the authoritative state, and the customer's work goes ahead on the booking it confirms.
- An expired, cancelled or consumed grant is never permission to book again.

**Every grant.** Per action, actor, release, target system and immutable record and version. It binds the exact payload (by hash) and an expiry. It is
consumed once, atomically on the server, in the same transaction as a durable claim. Claims and deduplication cover asynchronous work too. Grants can be
cancelled and revoked. No renewal and no automatic retry on an uncertain result: stop, read back, and a human decides. A refused request is never replayed
and enabling nothing releases a stored item.

**Independent paths must be blocked or proven inert before release.** Older and aliased deployments, the outbox dispatcher and its cron, the nightly crew
digest, the Calendar watch endpoint, inbound webhooks and Airtable automations act without this app's guard. The web guard governs only this app's web
actions. Release needs fresh independent verification of the exact release. A name listing of variables shows that a name exists and never proves what it
holds or which deployment reads it. Rollback is a described procedure with an owner, not an automatic event.

**GHL quote channel. Matt's final choice is pending and the gate stays shut. One channel per record, never both. The current push (E6) stays Held either way.**
- *Option A, one approved draft from the app.* A new, separately reviewed path, not the current push. A strict allowlist of customer-facing scope lines and
  prices, the customer total and minimal routing ids. No raw notes and no hidden economics in any field, note, line description or metadata. A test
  serializes the payload and fails on anything outside the allowlist. A person sends the quote once, separately, in GHL. No vendor action by the app. If
  this path creates any GHL link or push state for the estimate, the estimate is linked: the unlinked E7 route refuses it inside its write, and it waits for
  the linked route's own distinct G9 scope. It can never fall through to the unlinked route.
- *Option B, one approved manual GHL channel.* Staff create the quote in GHL by hand. The app never pushes and the estimate stays unlinked. Only this kind
  of quote can use the unlinked E7 route.
- Earlier test records, such as estimate 1431 and its GHL objects, stay separate. They are not the pilot bid and this plan neither reuses nor cleans them.

**Required G9 tests.** A delivered quote or an accepted amount that differs from the frozen original (total, version or scope) stops with zero writes. A
legacy estimate with a quote override is refused. An Option A estimate that gained a link is refused by the unlinked route, including when the link
appears between the read and the write. With each of the four step 4 values wrong in turn, and each missing in turn (a null `original_estimate_id` or
`estimate_value`, or no budget version 1 row), the handoff stops before any Gusto project is created. A grant whose exclusivity acknowledgement is missing
or unverified does not issue. A manual booking attempted during asynchronous Calendar delivery, and again during uncertain-result recovery, stops all
further effects and retries and leads to a read back with Matt, with no deletion, no duplicate and no Gusto project. An expired grant presented to book
again is refused.

**Calendar and Slack.** Inventory who can read each audience (main Calendar, each crew Calendar, each crew Slack channel, ops Slack) before any effect. A
serialized-payload test per audience proves crew-facing content carries no pricing or margin. Each Calendar target (main and crew) gets a stable external
identity derived from the job, the grant and the target, recorded in a durable claim before the call. An uncertain result (timeout, lost reply, failed id
write) marks the claim uncertain and stops. Recovery is a read back by that identity, and a retry follows only a new human decision while exclusive
scheduling responsibility still holds. Tests inject success
with a failed id write, a lost reply, a retry and concurrent submits, and assert no duplicate event at either target.

## 9. Gates

All gates start closed. Order: G1 first. G2 any time after G1 and before G5. G3 before G4. Then G4, G5, G6, G7, G8 in order. Every later G8
authorization (a resume, a read-only completion or a replacement) needs its own passed repeat G7 first (section 12). G9 is later and independent. No gate
implies another.

| Gate | Opens | Who | Scope and end |
|---|---|---|---|
| **G1** | This plan accepted | Matt | Documents only. Matt also accepts or declines the proposed read-only completion route (section 13 step 4, and section 15 question 7). Declined or undecided means it does not exist |
| **G2** | Read-only identity inventory | Matt approves. A named executor separate from implementers and reviewers (proposed Claude Sonnet 5.5, Matt confirms) runs it | Reads only. Ends when results reach Matt |
| **G3** | Design and build | (a) UX/UI designs delivered into Paper and approved by Matt before any implementation. (b) Dual adversarial design review of this plan. (c) Matt's explicit build go | Local commits only. Nothing applied or deployed |
| **G4** | Migration applied | Matt's go, named executor | The exact dual-reviewed SQL only: the role CHECK, the actor UUID and assurance columns with their CHECKs and guard triggers, the paired assurance columns on estimates and alerts with their CHECKs and guard triggers, the extended estimate immutability trigger enumerating `created_by`, `created_by_assurance` and the four original-request columns, the request-key and single-promotion constraints, the estimate's stored original request (draft binding, submitted stamp, input digest of caller-supplied inputs only), the key lock shared by save, discard and create, the append-only draft transition record with its guard, and the attribution and predicate RPCs (section 5, T2). No pricing, formula or rate change |
| **G5** | Enrollment | Matt only | Section 5 steps 2 to 5. Ends at the exact re-read |
| **G6** | Restricted deploy | Matt's go, named executor | The exact reviewed commit, with the allowlist set from the re-read |
| **G7** | Deployment verification (section 12), initial or repeat admission | Matt approves scope, and gives a separate go per person's sign-in | Repeat admission reconciles each row's creation and every later transition (section 12). Ends on the result in current-state |
| **G8** | The one authorized local new estimate | Matt, per authorization. Each needs a passed G7 after the last change and after any earlier authorization | One authorization names a single bid and is one of four kinds (section 13). Each records its pre-work evidence by the creation rule (section 5) before its first write. A **new** authorization covers its E1 drafts (explicit saves and discards), one E2 estimate (promotion included) and Jackson's comparable Fillout check. A **resume** names the same bid's verified live draft ids, their stored keys, their original bindings and baseline stamps, and exactly which E1 saves and which single E2 promotion it allows. A **read-only completion**, only if Matt accepted that route at G1, names the bid's one existing estimate, proven by the creation rule (section 5) whether it was a fresh direct or a promoted E2, and covers readback and the Fillout check with zero writes. A **replacement** is a different bid under its own separate go. Nothing beyond E1 and E2, so no alert, quote, presentation, acceptance, sign-off, scheduling, GHL, Calendar, Slack, Gusto or other external work. It does not carry to another bid, date or session. Ends with that authorization's scope readback, and release 1 ends when one passes with the bid's one E2 and its Fillout comparison |
| **G9** | The later handoff: quote, presentation and acceptance, booking, actuals, reconciliation, and any live effect | A separate later design, dual review and Matt's go per grant | Section 8. Not opened, implied or pre-authorized by G1 to G8 |

## 10. Tasks

Contract first. T1 freezes the guard API, variable name, role name, denial codes, the action registry type and the new RPC signatures (actor UUID
parameter, refusal texts). Then lanes run with disjoint paths, T2 writing the SQL and T4 and T5 the callers against the frozen signatures. Each implementer
has a different verifier. Authentication and financial permissions, migrations and data integrity, and payroll attribution are dual-review categories:
Claude Opus 5.5 and the independent Codex reviewer (GPT-6.3 Astra, High reasoning, Standard speed, separate and read-only) each review the design before
build, the resulting change and every fix round, blind to each other, with the same requirements and full base and head SHAs. No task changes a pricing
input, formula, rate or financial calculation.

| Task | Owns (and nothing else) | Model | Verifier | Runs with |
|---|---|---|---|---|
| D0 UX/UI for Matt's review in Paper: no-access page, sign-in flow, the held and denied states, the register entry points | Paper file only. No repo path | Named by the advisor | Matt | After G1, before any implementation (G3) |
| T1 Contract | `web/src/lib/access/` (non-test), `web/src/lib/workforce/` | GPT-6.2 Sol | Claude Sonnet 5.5 | First, alone |
| T2 Role, attribution and predicate migration, and pgTAP | new files in `supabase/migrations/` for the role CHECK, the actor UUID and assurance columns, CHECKs and guard triggers on drafts and presentations (immutable creator, discard, promotion and presenter actors, separate last saved by), the paired `created_by_assurance` and `resolved_by_assurance` columns with their CHECKs and guard triggers, the extended estimate immutability trigger enumerating `created_by`, `created_by_assurance` and the four original-request columns, the request-key and single-promotion unique constraints, the estimate's stored original request (draft binding or its explicit absence, submitted stamp, canonical digest of caller-supplied inputs only), the key lock shared by save, discard and create, the append-only draft transition table with its guard, and the service-role-only RPCs for stamp-checked draft save and discard, estimate create with in-transaction draft promotion and exact-replay comparison (section 5), presentation, acceptance and reversal, and category-overrun alert resolution, which stays Held in release 1 (actor UUID, eligibility check and in-write predicates, section 5 and 6), plus `supabase/tests/workforce_staff_role_test.sql` and `supabase/tests/pilot_attribution_predicates_test.sql` | GPT-6.2 Sol | Claude Sonnet 5.5 | With T1 once the role name and RPC signatures are frozen |
| T3 Shell and auth flow | `web/src/proxy.ts`, `web/src/lib/supabase/proxyDecision.ts`, `web/src/app/(app)/layout.tsx`, `web/src/app/(app)/page.tsx`, `web/src/app/(app)/jobs/layout.tsx`, `web/src/app/(app)/estimates/layout.tsx`, `web/src/app/(app)/EstimatorChip.tsx`, `web/src/app/auth/`, `web/src/lib/estimator.ts` (deleted only after T4 and T5 land) | Claude Sonnet 5.5 | GPT-6.2 Sol | T4, T5 |
| T4 Estimates | `web/src/app/(app)/estimates/` except its layout, `web/src/lib/estimates/` including `commercialLifecycle.ts`, `web/src/lib/ghl/`. Callers move to T2's RPCs with the verified Auth UUID on every path including drafts, create, status and correction; the form's request key and loaded save stamp (or its explicit absence) sent on save, discard and create, with every discard entry point (including the list `DraftDiscardButton` and the unparseable-draft fallback `DiscardDraftButton`) sending the draft id with the stored key and rendered stamp read from the trusted draft row and never its payload, refetching no newer stamp and refusing missing metadata, an exact replay shown as the stored estimate and any refusal shown with no retry loop, and the separate post-create promotion call removed; legacy history preserved; quoted price and override reason refused on create; markup handled exactly as today; E3 to E6 held; E7 held; E8 to E10 denied; GHL serializers unreachable from any allowed path | GPT-6.2 Sol | Claude Sonnet 5.5 | T3, T5 |
| T5 Jobs, snapshot and dispatcher boundary | `web/src/app/(app)/jobs/` except its layout, `web/src/lib/jobs/` (including the snapshot write, `scheduleActions.ts`, `exceptionActions.ts`, `alertActions.ts` moved to T2's alert RPC and kept Held), `web/src/lib/ledger/`, `web/src/lib/forecasts/`. No edge-function change | GPT-6.2 Sol | Claude Sonnet 5.5 | T3, T4 |
| T6 Proof suites | `web/src/lib/access/__tests__/` | Claude Sonnet 5.5 | GPT-6.2 Sol | After T3 to T5 |
| T7 Runbooks for G2 and G7 (initial and repeat admission, the chain reconciliation, the replay cases in section 12, the separate reconciliation of each key, new id and transition from durable evidence including several drafts per bid and reloaded forms, and lost-confirmation proof for both a fresh direct and a promoted E2 under the section 5 creation rule) | `docs/runbooks/` new page only | Claude Haiku 5.5 | GPT-6.2 Sol | With T6 |
| T8 Close | `docs/work/current-state.md`, `BUILD_LOG.md` | Claude Haiku 5.5, one writer | Claude Sonnet 5.5 | Last |

Each lane runs only its own directory's tests while siblings are active. One independent verifier runs the full suites once at the end, including the golden
pricing gate (411 tests when last logged), so no quoted price or formula moves. Commits use pathspecs, never `git add -A`. Advisors write nothing.

## 11. Proof (mocked sessions and fixtures, no real data, no live system)

This proves reviewed code and not the deployed environment, which section 12 checks.
- **Every denial.** One matrix-driven suite covers every registered action and page against every denied session: anonymous, not enrolled, `active` false,
  `pending`, `foreman`, a non-listed owner, a wrong Auth id, a missing variable, two or four ids, duplicate or malformed ids, a `getUser()` failure, and a
  signed-out replay of an old cookie. Each page redirects or shows the no-access page with zero repository or admin-client calls. Each action returns the fixed
  denial.
- **Held and Denied rows (E3 to E10 and J1 to J7, including J4 for every alert kind).** Spies on every outbound client,
  `fetch`, RPC, outbox, push-state and retry table record zero calls and zero rows, including after a Held action is called repeatedly. An unconditional
  Held or Denied action reads no argument and no domain table.
- **Conditional rows (E2 including promotion, and as future-design tests that open nothing in release 1, J4 and the unlinked E7 route).** A
  malformed identifier, an unknown one, and a wrong target (a linked estimate, an estimate with a job, a resolved alert, an alert of another kind) each
  refuse with zero writes and zero outbox, retry or outside effects. A race test changes the classification between the read and the write (a link,
  push state or job appears, or the alert is resolved concurrently) and proves the write refuses with the same zero effects. pgTAP runs these at the RPC level.
- **Allowed rows.** For each, the same spies record zero outside calls and zero outbox, push-state or retry rows. The RPC bodies and triggers are read at the
  reviewed commit. pgTAP on a disposable test database asserts no outbox row after each allowed RPC.
- **Attribution.** Every allowed write records the fixture's Auth UUID with `authenticated` assurance and the name at the time, including draft save,
  discard and promotion. The CHECKs reject an `authenticated` row with no UUID. An RPC call with a UUID that is not an active `owner` or
  `finance_staff` profile refuses. No protected action accepts an actor argument. A payload actor, a direct table write of any actor column, and a change
  to a set creator, discard, promotion or presenter actor each refuse with zero writes. A verified save by a second user updates last saved by and leaves
  the creator unchanged. Legacy rows are byte-identical before and after.
- **Promotion, replay and serialization (pgTAP and action tests).** A fresh create with an unbound key makes one estimate carrying the key, the no-draft
  marker, no stamp, the input digest, the verified actor with `authenticated` assurance and its creation time, and writes no draft or transition row. A
  promoted create carries the binding and submitted stamp, its promotion transition names the estimate, and the estimate, the draft and every
  transition of that draft carry the same key. An exact retry by the original actor,
  including after a lost response and after a rate or scope library change, returns that estimate with zero new rows, no recomputation and an unchanged
  digest, and the draft's promoted state does not refuse it. Each of these refuses with zero writes. The same key with a different input digest, a
  different draft binding (a draft where
  none was bound, none where one was bound, or another draft), a different submitted stamp, or a different eligible actor even with an otherwise exact
  request. A discarded, GHL-linked or stale draft, or a promoted draft where the request is not an exact replay. A key bound to a draft submitted without
  its draft id, and a draft id bound to another key. After a different actor's refusal the stored estimate still reads through R1 with its original
  actor unchanged. A
  signed-out or ineligible caller is denied by the guard before any comparison. Concurrent submits with one key, or for one draft, produce one estimate,
  and the loser receives the stored result only for an exact replay and otherwise refuses with zero writes. Save and create racing on a key with no draft
  yet resolve in either order to one outcome and never to both a new draft and an estimate on that key. Save first binds the key and the create without
  its draft id refuses. Create first leaves the save refused. A save with a stale stamp, or with no stamp when a draft now exists, refuses. A discard
  with a stale stamp after a newer save, or of a promoted, discarded or differently bound draft, refuses and leaves the draft and the transition record
  unchanged. pgTAP at the RPC and action tests on the list `DraftDiscardButton` and the unparseable-draft fallback `DiscardDraftButton` each show that a
  discard carrying a stale rendered stamp after a newer save, or with the key or the stamp missing, refuses with zero writes and leaves the draft and the
  transition record unchanged. The action tests also show that both entry points take the key and stamp from the trusted draft row and not the payload,
  including for an unparseable payload, and never refetch a newer stamp. Promotion and
  create commit or roll back together. A source scan fails if any separate promotion call, or any recovery write outside these RPCs, remains.
- **Transition record (pgTAP).** Every draft create, save, discard and promotion writes exactly one transition row in its own transaction, with the
  verified actor, before and after stamps and states, and for a promotion the resulting estimate. A rolled-back write leaves none. A direct insert,
  update or delete on the table refuses. Fixture chain, user A creates and saves draft D, then user B saves D and promotes it. D's creator stays A, the
  rows read A's create and save then B's save and promotion, each before-stamp equals the previous after-stamp, and the estimate's creator is B. The
  reconciliation of such a chain against authorization records is a runbook case (section 12), not a database rule.
- **Paired assurance (pgTAP).** Positive: an E2 create and, as a future-design test only, a category-overrun resolution through the T2 RPCs store the
  fixture UUID with `authenticated`.
  Negative, each refusing with zero writes: an `authenticated` row with a null actor, a payload `created_by`, an actor that differs from the RPC's verified
  actor, an ineligible UUID, a direct update, one column at a time, of `created_by`, `created_by_assurance`, the request key, the draft binding or its
  no-draft marker, the submitted stamp or the input digest, on a new row and on a legacy row (including setting a null value), and a change to a resolved
  alert's `resolved_at`, `resolved_by` or
  `resolved_by_assurance`. Legacy states still pass: an estimate created by the existing create RPC with a null `created_by`, a legacy fixture seeded before
  the migration with a real actor and no assurance reading back unchanged and labeled legacy, and the Calendar exception RPC still resolving its alert with
  no actor. The four mutable estimate columns still update, and the existing pgTAP suites run unchanged and stay green. A source scan fails if app code
  writes either pair outside the T2 RPCs.
- **Pricing.** E2 recomputes total, labor hours, labor dollars and the rate snapshot server-side. A non-default valid markup (for example 32.5) is accepted
  and the stored result equals the unmodified calculator's output for those inputs. An input the existing validation rejects (a negative or non-numeric
  markup) is still rejected, and no new rule is added. A client quoted price or override reason is refused. Line prices that do not split the server total
  are refused. The golden pricing gate stays green. The legacy-override and differing-amount tests belong to the G9 design (section 8).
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
1. **Release identity.** A platform readback shows the live deployment is the reviewed commit. A catalog readback of the live database compares each
   deployed function definition, CHECK constraint, column and EXECUTE grant from G4 with the reviewed SQL itself. That explicitly includes the paired
   `created_by_assurance` and `resolved_by_assurance` columns and their CHECKs, both guard triggers with their functions, the extended estimate immutability
   function with its enumerated watched columns (`created_by`, `created_by_assurance` and the four original-request columns), the four mutable columns
   left out, and its trigger binding, the draft and presentation actor guards, the request-key and single-promotion constraints, the estimate's stored
   original request columns, the draft transition table with its guard, and the draft save and discard, E2 (with promotion, the key lock and the replay
   comparison)
   and J4 RPC bodies. A migration filename, version or history row is not proof.
2. **Every address.** List the production domain, platform addresses, aliases and older deployments that respond. Record for each whether it runs guarded or
   older code. Any reachable open build is closed or protected before G8, which is a separate live change with its own go.
3. **Anonymous probes.** Plain GET or HEAD only, and only to a fixed list proven by T6 to write nothing on render: `/`, `/estimates`, `/jobs`, `/auth/sign-in`
   and the no-access page. Never a detail route (so never `/jobs/[jobNumber]` or `/estimates/[id]`), never the auth callback and never an action. Each guarded
   one returns a redirect or the no-access page and no data. Action denial is Replay from section 11, not Verified live.
4. **Sign-in, one person at a time.** Each of Matt, Dane and Jackson needs a separate go from Matt, because sign-in sends a login email and writes a session.
   All three legs are mandatory and none is waived. Each reaches only the list pages and never opens the new-estimate form, saves or submits anything.
   Each matches the private mapping exactly (person, Auth id, role, active),
   signs out, and a replay of the old cookie denies. The mapping comparison is recorded privately and only its pass or fail appears anywhere else. A person
   who cannot sign in, or whose result does not match the mapping, is a failed leg.
   **Negative identity.** A live sign-in by an ineligible identity runs only if an existing identity already authorized for that use is available. None is
   created for it. Without one, that leg is recorded as Pending, and the offline denial suite (section 11) is mandatory and recorded as Replay, never as
   Verified live.
5. **Independent paths.** A read-only inventory, as counts and states, of unprocessed and dead-lettered outbox rows, scheduled jobs and the functions and
   crons that can write to GHL, Calendar or Slack, plus the admission readback below.
6. **Config proof is behavioral.** A request that must deny and a request that must admit, never a listing of variable names.

**Initial or repeat admission.** The mode comes from Matt's own private record of G8 authorizations, never from a row count, because a count cannot show
whether work was lost or removed.
- *Initial* (no G8 authorization has ever issued): drafts and estimates carrying `authenticated` attribution must number zero.
- *Repeat* (every G7 after any G8 authorization issued, including after a rollback, a redeploy, or before a resume or replacement): before each G8
  authorization's first write, the executor records privately, read-only, the ids, keys, states, actors and stamps of every authenticated draft and
  estimate, and the transition record, as that authorization's pre-work evidence, held by Matt beside the intent items the creation rule lists (section
  5). No future row id, browser-generated key or input digest is required. The repeat readback reads every such row now, with the estimate
  mutation audit, the draft
  promotion and discard records and every transition row. It reconciles the chain, never one approval for a whole mutable row. Each persisted key, new
  id and transition reconciles separately from durable evidence under that rule. Each row's creation must match exactly one authorization under that
  rule. Each later transition must match an allowance named by the authorization it falls
  in, with its before-stamp equal to the baseline that authorization named or to the after-stamp of the transition before it. There must be no extra
  row or transition, no changed immutable value, no missing row and no weakened control (step 1). Rows the authorizations never touched must be
  unchanged. A row or transition written after the last evidence and before a post-write readback (a lost response, or work before a rollback) is
  admitted only when its durable proof (the immutable estimate for a fresh direct E2, and the transition rows for drafts and promotion) and Matt's
  private record agree under that rule, matched by bid details, actor, scope, window and any baseline ids, keys and stamps, with each new key and id read
  from the durable proof and never required beforehand. Neither record admits it alone, and it is
  never assumed. Retained rows stay as history and are current work of a later authorization only for
  the transitions it names.
- *Replay cases*, each required in the T7 runbook.
  - *Drafts only.* The partial drafts are retained. Resuming needs a resume authorization naming each draft, its stored key, its original binding and
    its baseline stamp, with the draft shown live and its key and stamp unchanged since the evidence.
  - *Several drafts and reloads.* One authorization's bid has two drafts with different keys, and a reloaded form produced a key that was never saved.
    Each draft and its transitions reconcile on their own to that authorization, the unsaved key leaves no row to find, and the bid has at most one E2
    across all keys.
  - *Resume chain.* User A creates and saves draft D under one authorization, which ends before its E2. A repeat G7 passes. A resume authorization
    names D. User B saves D and promotes it. The next repeat G7 passes only if D's creation reconciles to the first authorization with A as creator,
    B's save and promotion reconcile to the resume with an unbroken stamp chain from its named baseline, and the estimate's creator is B. Any save,
    discard or promotion on D outside the resume's named allowances, including one between the two authorizations, stops.
  - *After E2.* The estimate and its promoted draft are retained, and any further E2 for that bid stops.
  - *Nothing to resume.* No saves, or only discarded drafts, and no estimate. The bid stops or is replaced (section 13).
  - *Lost E2 confirmation.* While the authorization is open, the original actor's exact retry returns the stored estimate. Once it has ended, the only
    route is a read-only completion if Matt accepted that route, and otherwise the bid stops (section 13). The runbook covers both proofs of the
    creation rule (section 5). For a fresh direct E2 the estimate alone, with the no-draft marker and no stamp, matches the evidence and no draft or
    transition exists. For a promoted E2 the binding, submitted stamp and promotion transition also match, with one key on the estimate, the draft and
    its transitions. Ambiguous, extra, contradictory or missing evidence in either case stops.
  - *Replacement with retained history.* The earlier rows stay attributed to their authorization, the new evidence lists them, and the new scope
    readback counts only rows and transitions after it.
  - *Tampering.* A changed actor, assurance, stamp, key or original-request value, a missing row, a promoted draft without its estimate, an estimate
    whose binding, draft, key or actor does not
    match, a transition row that breaks the stamp chain or matches no named allowance, or an unexplained mutation audit row stops.
- Any conflict or uncertainty stops, G8 stays closed, and Matt reconciles. Nothing is rewritten or deleted to make a readback pass.

G7 passes only if steps 1 to 6 pass for all three people, with the negative identity leg either passed live or Pending with its Replay proof recorded. A
failing or skipped required step has no waiver. Results go to `docs/work/current-state.md` in the location vocabulary, with no identifiers. Any later
change to the build, migration or environment, other than entering data under an open G8 authorization, voids the result and the checks repeat, in
repeat mode once any G8 authorization has issued. A failed or missing check keeps G8 closed.

## 13. Pilot sequence

**Release 1, after G8. This is the whole of release 1's pilot.**
1. Matt confirms the pilot bid. It is fresh, unscheduled and not excluded (section 6). No prior job record, Gusto project or app estimate exists for it,
   except the one estimate a read-only completion names (step 4). Estimate 1431 is excluded. The pre-work evidence for this authorization is recorded
   (sections 5 and 12) before any write.
2. Jackson builds it once in the app (any E1 drafts, saved explicitly, then one E2 estimate that promotes the draft in the same transaction, with any
   markup the existing validation accepts) and once in Fillout. Compare total, person-hours and labor dollars. Label any variance from evidence and
   otherwise unknown. Fillout is never adopted automatically and no price moves. This comparison is required. No other bid gets a real draft or estimate
   under this authorization. Under a resume, only the saves and the promotion it names run. Under a read-only completion, only the comparison runs.
3. **Scope readback.** A named executor reads, read-only from the database, every draft and estimate carrying `authenticated` attribution, every
   transition row and the mutation audit. Matt confirms privately that every row, key and transition absent from the pre-work evidence reconciles on its
   own, from durable evidence, to the named bid and to an allowance of this authorization, that exactly one E2 estimate exists for the bid across all
   keys, proven by the creation rule in section 5 (or none,
   with the drafts recorded as partial
   under step 4), and that every retained row is unchanged except by the transitions this authorization named. A read-only completion passes only with
   no new row or transition at all. Any other row or transition stops the pilot and goes to Matt. Nothing is deleted or rewritten, and that row is
   excluded. No step of the run, readback or recovery writes any alert (J4 stays Held). The readback calls no GHL, Calendar, Slack or Gusto, and the
   offline proof (section 11) shows E1 and E2 make no outside call.
4. **After an authorization ends.** If it ends before its E2 (partial drafts), with an uncertain result, or across a rollback, nothing continues on it.
   An exact retry of a lost response belongs to the open authorization only (section 5) and never runs after it ends. A resume continues live drafts of
   a bid that has no estimate. A read-only completion writes nothing for a bid whose one estimate exists. The three never stand in for one another.
   Matt may then issue one new scoped
   G8 authorization, after a passed repeat G7, of one of these kinds. No permission is implied by an earlier authorization.
   - *Resume.* The same bid, which has no estimate yet. It names the verified live draft ids, their stored keys, their original bindings, their baseline
     stamps, and exactly
     which E1 saves and which single E2 promotion it allows. Only those transitions are current work. Each draft keeps its creator, its creation
     provenance and its history. Resuming never makes a second E2 for a bid that already has one.
   - *Read-only completion (proposed for Matt's decision at G1, no authority until he accepts it).* For an E2 whose confirmation was lost after its
     authorization ended, whether it was a fresh direct E2 or a promoted E2. The repeat G7 must first prove exactly one committed estimate on that bid
     by the creation rule (section 5), matching the earlier authorization's evidence and Matt's original approval. A fresh direct E2 needs no draft or
     transition. A promoted E2 also needs its binding, submitted stamp and promotion transition, with one key on the estimate, the draft and its
     transitions. Evidence that is ambiguous, extra, contradictory or missing stops the bid. A new scoped completion-only go may then name only that estimate. It grants readback and the same Fillout comparison, with zero
     writes, no E1 or E2 and no
     second bid, and its scope readback verifies at close that the baseline is unchanged. It is a narrow, explicit exception to two rules only, that no
     app estimate already exists for the bid (step 1) and that each authorization makes its own one E2. Every other eligibility condition still
     applies. If anything is uncertain, the bid is no longer eligible, or Matt declines, the bid stops.
   - *Replacement.* A different bid, by a separate go. The earlier rows stay retained history and are never admitted as current.

   If an authorization ends with no estimate and no live draft (no saves, or only discarded drafts), nothing remains to resume or complete. The bid
   stops, and continuing needs a replacement under a separate go. Restarting the same bid instead is a DEFERRED decision (section 15, question 8). This
   plan neither authorizes it nor adds a grant kind for it.
5. Release 1 ends when a scope readback passes with the bid's one E2 and its Fillout comparison, under the authorization that made the E2 or under a read-only
   completion. The app records no quote, presentation, acceptance, booking, job number, actuals or payroll for this bid.

**Normal operations continue unchanged.** Staff quote and book this customer on their normal timeline, outside the app, exactly as today. Dane never
pauses or delays a quote or booking for the pilot. If the job is quoted or booked outside the G9 handoff, it leaves the app trial for good and is never
scheduled in the app. The G9 handoff then uses a new eligible bid.

**Everything after this is the G9 handoff (section 8)**, in its stated order: fresh unbooked bid, one quote through the approved channel, presentation
then acceptance with an exact match to the frozen original, one booking with its read back, the Gusto project created by hand before any shift, worked
shifts and actuals, then reconciliation of all paid hours and dollars, with any correction reopening it.

## 14. Hazards and rollback

- Deploying after the migration and before G5 applies denies everyone, which is the safe direction.
- Never roll back by redeploying the pre-restriction commit or promoting an older deployment. Both reopen the app.
- Nothing here relies on an environment variable change being instant. A hosting variable change reaches only new deployments, so a variable removal is a
  new deployment to verify by readback, and it is not a rollback by itself.
- Rollback, in order, and never automatic. (1) Set the affected profiles inactive. The guarded build reads the profile on every request, so confirm it with an
  actual denied request once G7 has shown this. (2) Redeploy the last known good restricted build, identified and reviewed before G6, and read back what is
  live. (3) With Matt's go, apply platform-level protection and confirm it by request. The owner of each step is named before G6, and G7 repeats after any
  rollback, in repeat mode once any G8 authorization has issued (section 12). Rows and transitions written before a rollback and its post-write readback
  are reconciled there, never deleted or rewritten, and no open G8 authorization survives a rollback. No exact retry runs across a rollback. Work on the
  bid continues only through a resume, a read-only completion if Matt accepted that route, or a replacement, each under its own go after a repeat G7.
- The hard stops govern this app's web actions only. They do not stop queued outbox events, scheduled functions, writes made directly in other systems or
  older deployments. Section 12 step 5 inventories them, and G9 requires them blocked or proven inert.
- Rollback restricts access and removes no data. Reverting the role CHECK needs its own migration review, with no `finance_staff` row present. The
  attribution columns, their CHECKs and the transition record are never dropped while any row carries `authenticated` attribution, and legacy rows are
  never rewritten.
- Matt may close the open production app at platform level before this ships. It is a live change with its own go and is not assumed here.

## 15. Questions for Matt

1. Who owns the restricted register, and where does it live? Needed before the G9 handoff reaches actuals, not for release 1.
2. Which fresh bid is the release 1 pilot bid?
3. For G9: the final quote channel, Option A (one approved draft from the app) or Option B (manual in GHL)?
4. Approve the G2 inventory, and name who runs it and the later Supabase and Vercel steps. Where do the private results go?
5. For G9: Slack bot invitation to the crew channels before the first schedule, or accept a dead-lettered crew message on the first run?
6. Manual fallback if access cannot clear in time: Dane books on his normal timeline, and Calendar, Gusto and quoting stay exactly as they are today. This
   applies before any booking commits. After an app booking commits, a conflict is reconciled by read back first (section 8).
7. Accept or decline the proposed read-only completion route (section 13, step 4) as part of accepting this plan at G1? Until Matt accepts it, a lost E2
   confirmation found after its authorization ended stops the bid, and continuing needs a replacement under a separate go.
8. DEFERRED. Same-bid restart. When an authorization ends with no estimate and no live draft (no saves, or only discarded drafts), this plan stops the
   bid and continuing needs a replacement. Matt may consider at G1 whether the same bid could restart instead. Nothing here authorizes that or adds a
   grant kind for it.
