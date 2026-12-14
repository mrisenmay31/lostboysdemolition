# Agent instructions

Read [CLAUDE.md](CLAUDE.md) first. It holds the project instructions for every provider.

The authoritative model policy is the
[Model assignment and advisor policy](CLAUDE.md#model-assignment-and-advisor-policy-matt-2026-12-14) section under
Standing Instructions in CLAUDE.md. Apply it in full.

**Hard advisor boundary.** In an advisor session GPT-6.3 Astra and Claude Fable 5.2 are strictly advisor-only in
every role, including as a parent, a child, a retry, an emergency and a fallback. They never write or edit code or
project files, run commands or tests, apply fixes, migrations or deployments, take production actions
or perform adversarial reviews. All execution goes to explicitly named eligible agents. Claude Fable 5.2 has no
exception.

**Independent Codex reviewer.** The one exception is a separate, fresh, isolated GPT-6.3 Astra reviewer dispatched
by name with High reasoning and Standard speed (the default tier, which excludes Fast and priority modes). It is
read-only and returns findings only in its reply. It cannot implement, edit or write files, run operational
commands, fix, test, migrate, verify, merge, release or deploy, and it has no secrets or production access. The
advisor session never reviews or executes, even when a reviewer instance runs the same model.

## Session procedures

These are instructed manual steps. No hook or script runs them. The canonical procedures for session start,
session close and review gates are in [docs/development/agent-workflow.md](docs/development/agent-workflow.md).

- Current state (one compact summary, replaced in place) is `docs/work/current-state.md`.
- Direction is `docs/2026-12-14-profitability-roadmap.md`. It outranks legacy documents and session memory.
- The active plan is `BUILD_PLAN.md` under `## 30-day implementation plan`. History is `BUILD_LOG.md`.
- Skill wrappers for Claude sessions are in `.claude/skills/session-start/`, `.claude/skills/session-close/` and
  `.claude/skills/adversarial-review/`. Codex and other providers open the workflow page and follow the same sections.
- Start a session by having a named eligible agent inspect the machine read-only, then report scope, gaps, owned and
  blocked items and the intended endpoint to Matt before acting. Never pull, revert or push without his go.
- Close a session through one named delegated writer. Commit with a pathspec and push only on Matt's go.
- Dual adversarial reviews name Claude Opus 5.5 and the independent Codex reviewer (GPT-6.3 Astra, High reasoning,
  Standard speed) explicitly. They never use a CLI default model or an advisor session, and they run on the design,
  the change and every fix round with the same requirements and exact head, blind to each other in every round.
