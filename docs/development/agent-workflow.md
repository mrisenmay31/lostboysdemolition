# Agent workflow — session start, close and review

> **Status.** Current as of 2026-12-14. Canonical for every provider. `CLAUDE.md` and `AGENTS.md` both point here.
>
> **These are instructed manual steps.** No hook, script or scheduler runs them. A session follows them because
> the entry files say so, and the skills in `.claude/skills/` are thin wrappers that send the reader back to this
> page. Any agent can follow this page directly with no tool or skill installed.

## Authority and where things live

The model rules in `CLAUDE.md` ([Model assignment and advisor policy](../../CLAUDE.md#model-assignment-and-advisor-policy-matt-2026-12-14)) are authoritative for every session. This
page adds procedure and never loosens a rule there. When documents disagree, the order is Matt's latest direction,
then the [December 14 roadmap](../2026-12-14-profitability-roadmap.md), then the active plan in `BUILD_PLAN.md`,
then older documents. Project memory is a pointer to verify against these files and never a source of status.

| Need | Location |
|---|---|
| Model rules, advisor boundary, independent Codex reviewer, dual-review categories | `CLAUDE.md` → Standing Instructions → Model assignment and advisor policy |
| Current state (one compact summary, replaced in place) | `docs/work/current-state.md` |
| Direction | `docs/2026-12-14-profitability-roadmap.md` |
| Active plan | `BUILD_PLAN.md` → `## 30-day implementation plan` |
| History | `BUILD_LOG.md` → Entries (newest first) |
| Older context, on demand | `DISCOVERY_2026-07-31.md`, `SYSTEM_AUDIT_2026-07-30.md`, `docs/superpowers/`, `docs/archive/` |
| Skills (wrappers for this page) | `.claude/skills/session-start/`, `.claude/skills/session-close/`, `.claude/skills/adversarial-review/` |

If `docs/work/current-state.md` is missing, say so in the start report and fall back to the newest `BUILD_LOG.md`
entry. Never rebuild state from memory.

## Who does what

The advisor orchestrates. It chooses lanes, names models, dispatches agents, interprets reports, resolves
disagreements and recommends releases to Matt. It never inspects the machine, edits files, runs commands, writes
the log or performs a review. Every one of those goes to a named eligible agent. When the session itself runs on an
eligible execution model, that session may do the inspection and writing directly. Every dispatch names its model.
A separate reviewer instance that runs the same model as the advisor is a different role. It does not change the
advisor's restrictions, and the advisor session never acts as that reviewer.

## Session start

### 1. Inspect the local machine (named eligible agent, read-only)

The agent runs read-only commands and returns evidence. It does not pull, merge, rebase, switch branches, reset,
revert, stash, clean or push. Those need Matt's go.

| Check | Command or source | Record |
|---|---|---|
| Machine and directory | `hostname`, `pwd` | Exact values |
| Branch and exact commit | `git branch --show-current`, `git rev-parse HEAD` | Branch and full SHA |
| Dirty status | `git status --short`, `git stash list` | Each modified or untracked path, or "clean" |
| Worktrees and lane branches | `git worktree list`, `git branch -vv` | Path, branch, SHA for each |
| Remote parity | `git rev-list --left-right --count HEAD...@{upstream}` | Label **cached** when the remote ref is from an earlier fetch. Label **verified** only when a fetch ran this session, with the time |
| Deployment, when applicable and permitted | Platform read (Vercel, Supabase) | Label **verified live** with what was observed, otherwise **last recorded** from current-state |

A fetch is read-only and allowed when the permission gate allows network reads. Skip it otherwise and keep the
parity label as cached. Anything that touches production, secrets or a live account waits for explicit permission.

### 2. Load context in this order

1. The model rules in `CLAUDE.md` (the section named above).
2. `docs/work/current-state.md`, the one current state.
3. The December direction, `docs/2026-12-14-profitability-roadmap.md`.
4. The active plan, `BUILD_PLAN.md` → `## 30-day implementation plan`.
5. The last three relevant `BUILD_LOG.md` entries. Relevant means they touch the same area as the intended work.
6. Archives, the backlog and older plans by need. Search them by keyword and read only the matching part.

`CLAUDE.md` carries long historical sections. Treat their status rows and "next" lines as history with dates, and
take the current endpoint from current-state.

### 3. Report to Matt before acting

Send the start report (template below). It covers scope, gaps, owned and blocked items, the intended endpoint, the
named models per lane, the approvals needed and the parallel work available. State gaps plainly, for example a
missing current-state file, an unverified remote or an unreachable deployment. The endpoint is a target. Matt can
change it and nothing forces the session to stop at it.

### 4. Approvals

- **Reuse** an earlier explicit approval by checking the dated instruction from Matt against the intended action,
  scope and any limits. Record the date, scope and source in current-state. Standing authorization directly from
  Matt applies within its terms and needs no repeat approval. A draft status or log entry does not grant permission.
- **New builds** follow the Build Planning Rule in `CLAUDE.md`. Present the plan and wait for approval.
- **Matt-only gates** are push, deploy, migrations, production data changes, each deletion (per item) and any write to
  an external service such as GHL, Slack, Stripe, Calendar, Gusto or Coast. Use the actual project permission gates
  and never route around them.
- **Every phase** opens with the model recommendation the policy requires.

### 5. Plan for interruption

For each lane the start report names the last known good commit, what is staged or in flight, how to detect partial
state (`git status`, worktree list, unapplied migration files) and the resume action. After an interruption, a named
agent inspects each worktree read-only and reports the diff and status. Matt or the advisor then chooses to resume or
discard. Discarding work needs Matt's approval.

If current-state or the build log is dirty or staged, report the partial close and use the latest committed
versions of both files as the recovery reference. Compare the working and staged diffs with that pair and
reconcile the supported changes in place. Preserve pending edits and flag conflicts. Confirm any recorded approval
against Matt's actual dated direction before relying on it.

## While the session runs

- Run independent tasks concurrently with disjoint file ownership. Name the files each agent owns in its brief and
  state that everything else is off-limits. Scope test runs to the agent's own directory while siblings are active.
  A delegated verifier runs the full suite once at the end.
- Commit with a pathspec (`git commit -m "…" -- <paths>`) and use `git add <path>` only for brand-new files. Never
  use `git add -A` or a bare `git commit` in a shared worktree.
- Delete nothing without Matt's per-item approval. Look at the target before overwriting.
- Report outcomes faithfully. Failing tests, skipped steps and unverified claims go in the report with their output.

## Session close

A close records what happened and what comes next so a fresh session resumes without re-deriving anything.

1. **Collect lane reports.** Each agent returns a short report (lane template below) with commits, files, tests run,
   approvals used and open items.
2. **Dispatch one named delegated writer.** The advisor names the model, for example Claude Haiku 5.5 or Claude
   Sonnet 5.5 per the assignment table. One writer consolidates all parallel reports so the log has a single voice.
3. **Reconcile the latest base before writing.** The writer re-reads the live `HEAD`, `docs/work/current-state.md` and
   the top of `BUILD_LOG.md` at write time, then applies its edits on top. It never overwrites a sibling's change.
   When the file changed since the lane started, it merges by hand and flags anything it cannot reconcile.
4. **Record these items.** Completed work and staged work as separate lists. Test evidence with the command, the
   counts, the result and the exact commit. Approvals received and used. Open findings with severity. Unresolved
   work. The resume action. The next endpoint.
5. **Update the one current state.** Replace `docs/work/current-state.md` in place. It stays compact and carries the
   next endpoint, permissions and blocked items, and source and deploy evidence. It is never a history.
6. **Append the history.** Add an entry at the top of `BUILD_LOG.md` → Entries under the existing standing rule in
   `CLAUDE.md`, and update the status-at-a-glance table when a component's status changed. Docs-only and system
   changes need an entry too.
7. **Keep memory light.** Save a durable fact to project memory only when it will matter later and no repo file
   already records it. Memory never repeats status, which lives in current-state and the log.
8. **Leave `NEXT_SESSION_PROMPT.md` alone** unless a path it names moved. It is a stable pointer.
9. **Commit locally with a pathspec** on the owned files. When both current-state and the build log change,
   commit them together in one scoped commit. Pushing needs Matt's go. Say in the report that nothing was pushed
   when that is the case.
10. **Report to Matt** using the location vocabulary below, the resume action and the next endpoint.

### Location vocabulary

Use these words exactly so a claim always says where the work sits.

| Word | Meaning | Evidence |
|---|---|---|
| Local | In a working tree, uncommitted | `git status` output |
| Committed | In a local commit | Full SHA |
| Pushed | The remote ref holds the commit | Remote ref SHA from a fetch this session |
| Deployed | The platform serves the version | Platform readback, such as function version or deployment id |
| Verified live | Observed behavior in production | What was exercised and what came back |
| Replay | Shown on recorded or sample data | Which dataset and result |
| Pending | Not done or not checked | Owner and what unblocks it |

### Release evidence and rollback checklist

Complete this before Matt's release go. After the go, a delegated executor performs the release.

- [ ] Exact commit or range to release, as full SHAs
- [ ] Task reviews and the whole-branch review passed, with report paths
- [ ] Dual reviews passed when the change touches any of the seven categories, with both verdicts
- [ ] Fresh independent verification on the exact commit, with command, counts and result
- [ ] Every approval needed, with who gave it and when
- [ ] Migration or function changes listed, with the readback to run afterward (for the functions that carry the
      `--no-verify-jwt` invariant, the deploy section of `CLAUDE.md` applies)
- [ ] Rollback path written down before release (previous commit or function version, reverse migration or restore
      step, who runs it) and any step that cannot be reversed called out
- [ ] Post-release check named, such as the route, query or log that proves the change is live
- [ ] Release outcome recorded in current-state and the log with the location words above

## Review gates

Reviews scale with risk. Do not stack process beyond what follows.

| Change | Required review |
|---|---|
| Docs-only edit that changes no sensitive design or policy | One independent spec and quality check by a named agent |
| Policy, permission or sensitive design documents | The full gates below |
| Implementation task | Independent spec-compliance and quality review per task |
| Whole branch | A fresh review of the full range before release |
| Any of the seven dual-review categories | Two independent adversarial reviews on the design before build, on the resulting change and on every fix round |
| Release | Fresh independent verification, then Matt's go |

### The seven dual-review categories

Financial calculations and forecasts. Payroll and labor attribution. Invoice and payment reconciliation. Migrations
and data integrity. Authentication and financial permissions. Changes to automated estimating formulas. AI agent
access and permissions.

### Running a dual review

- **Models.** Claude Opus 5.5 and the independent Codex reviewer, each named in its brief. The Codex reviewer is a
  separate, fresh, isolated GPT-6.3 Astra instance named with High reasoning and Standard speed. Standard is the
  default speed tier and excludes Fast and priority modes. A brief that leaves the model, the reasoning level or the
  speed unnamed is invalid. Never rely on a CLI default model. The advisor session never acts as a reviewer, and
  Claude Fable 5.2 never reviews. GPT-6.2 Astra no longer serves as the named Codex reviewer.
- **No implicit fallback.** When either named reviewer is unavailable, say so, propose an eligible alternative and
  wait for Matt's decision.
- **Identical inputs.** Both reviewers get the same requirements and the same exact revision or range as full SHAs.
- **Verify before reading.** Each reviewer runs `git rev-parse HEAD` in its checkout and confirms it equals the SHA in
  the brief before reading any file. A mismatch stops the review.
- **Isolation.** A named agent prepares a detached, read-only checkout for each reviewer. Reviewers edit nothing, commit
  nothing and have no production access and no secrets. They do not see each other's work or the author's reasoning,
  and that blindness holds through re-review. The Codex reviewer inspects only the supplied artifacts and the local
  read-only repository evidence at the stated head, and it receives nothing from the advisor's conversation.
- **Reviewer limits.** Neither reviewer implements, writes or modifies files, runs operational commands, applies
  fixes, runs tests or migrations, takes on verification duties, merges, releases or deploys. Read-only inspection
  such as `git rev-parse HEAD` is allowed.
- **Output.** Each reviewer returns a compact report with a verdict and findings in the format below. The report
  comes back in the reviewer's reply and no reviewer writes it to disk.

### Findings, severity and verdicts

Every finding carries an id, a severity, `file:line` at the reviewed SHA, a confidence level with its basis, and an
actionable example. The example is a concrete input or scenario and the wrong result it produces.

| Severity | Meaning | Closes when |
|---|---|---|
| Blocker | Wrong money, data or access outcome, or a broken invariant | Fixed and re-reviewed |
| Major | Likely defect or missing test on a core path | Fixed and re-reviewed, or deferred with Matt's approval |
| Minor | Real defect with small impact | Fixed, or deferred with an owner and a revisit trigger |
| Nit | Clarity or style | Optional |

| Verdict | Use when |
|---|---|
| APPROVE | No open findings |
| APPROVE WITH NITS | Only Minor and Nit findings, none affecting the stated requirements |
| BLOCK | Any open Blocker or Major finding |

### Disposition

A named agent that is neither reviewer nor author, and never an advisor, merges the reports into a disposition table.
Each finding is **accepted**, **rejected** or **deferred**, with the evidence and reason for the call, and an owner and
revisit date or trigger for every deferral. A finding that depends on a material decision goes to Matt with options
and a recommendation. The advisor interprets the table and recommends. It does not decide for Matt.

### Fix re-review

Accepted findings go back to the implementer. A fresh reviewer checks the fix range and the areas it affects
independently of the author. For dual-review categories, both named reviewers get the same requirements and
full fix range with exact base and head SHAs, each in a fresh isolated instance. If context is needed,
each receives only its own prior findings and closure conditions. Keep peer conclusions, the combined
disposition and author rationale outside the review briefs. Both reviewers must return APPROVE or APPROVE
WITH NITS before the fix round closes.
The re-reviewer states the assumptions and invariants the fix changes and checks them, for example the golden-321
pricing gate, the rule that no quoted price moves and the no-pricing-to-crew-channels rule. It also names the
regression cases it exercised.

### Fresh verification and release eligibility

An agent independent of the implementer (default GPT-6.2 Sol, alternate Claude Sonnet 5.5) runs the relevant suite on
the exact commit and records the command, counts and result. GPT-6.3 Astra takes no verification duties. The change is release-eligible when every gate above has
passed, the evidence checklist is complete and each required approval is in hand. Matt gives the final go.

## Templates

### Start report

- **Machine and tree** — host, branch, full SHA, dirty status, worktrees
- **Parity** — remote parity with the label cached or verified and the time
- **Deployment** — verified live or last recorded, with the source
- **Context loaded** — files read, plus any that were missing
- **Scope** — what this session will do
- **Gaps** — anything unknown or unverified
- **Owned items and blocked items** — owner and what each waits on
- **Intended endpoint** — the target, which Matt can change
- **Models and lanes** — named model per lane, rationale, parallel work
- **Approvals** — those reused with their source, and those requested
- **Recovery plan** — last good commit and resume action per lane

### Lane report

- **Lane and model** — name and the exact model
- **Commits and files** — full SHAs and paths, with pathspec used
- **Tests** — command, counts, result, commit
- **Approvals used** — who and when
- **Open findings** — severity and owner
- **Unresolved work and resume action**
- **Location of the work** — Local, Committed, Pushed, Deployed, Verified live, Replay or Pending

### `docs/work/current-state.md` shape

Replace in place. Keep it to a page.

- **As of** — date and the commit it was checked against
- **Next endpoint** — one line
- **Resume action** — one line
- **Permissions and blocked items** — approvals held with scope and date, and what waits on Matt
- **Source evidence** — branch, commit, tree status, remote parity label
- **Deploy evidence** — what is deployed and how it was read back
- **Open findings and unresolved work** — short list with owners
- **Pointers** — roadmap, plan and the latest log entry

### `BUILD_LOG.md` entry shape

Heading `### YYYY-MM-DD — Session N · Title`, then short paragraphs covering what shipped, what is staged, decisions
and approvals, test evidence, defects found and not fixed, and what the next session needs to know. State the location
of each item with the vocabulary above.

### Review brief

- **Reviewer model** — named, with reasoning level and speed for the Codex reviewer (GPT-6.3 Astra, High, Standard)
- **Requirements** — the same text given to the other reviewer
- **Exact revision or range** — full SHAs, plus the instruction to verify `git rev-parse HEAD` first
- **Mode** — read-only, findings only in the reply, no file or report writes, no operational commands, no production, no secrets, no sibling reports
- **Invariants and areas of concern** — listed
- **Output** — verdict, findings with id, severity, `file:line`, confidence and actionable example

### Disposition table

| Id | Severity | Call | Evidence and reason | Owner | Revisit |
|---|---|---|---|---|---|
| R1-1 | Major | Accepted | One line citing the reviewer's example and the check made | Agent name | — |
| R2-3 | Minor | Deferred | Reason | Owner | Date or trigger |

## Skills and fallback

The three skills under `.claude/skills/` carry a short checklist and send the reader to the matching section here.
They are tracked in git (force-added, because `.claude/` is otherwise ignored). If skills are unavailable in a
provider or session, open this page and follow the same sections directly.

| Skill | Section |
|---|---|
| `session-start` | [Session start](#session-start) |
| `session-close` | [Session close](#session-close) |
| `adversarial-review` | [Review gates](#review-gates) |
