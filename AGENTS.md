# Agent instructions

Read [CLAUDE.md](CLAUDE.md) first. It holds the project instructions for every provider.

The authoritative model policy is the
[Model assignment and advisor policy](CLAUDE.md#model-assignment-and-advisor-policy-matt-2026-12-14) section under
Standing Instructions in CLAUDE.md. Apply it in full.

**Hard advisor boundary.** Claude Fable 5.2 is advisor-only in all sessions and roles, including parent, child,
retry, emergency and fallback. GPT-6.3 Astra has the same boundary except for the separate review role below.
Across all sessions neither model writes or edits any files, including documentation, logs or memory, or serves
as implementer, executor or verifier. Advisors never run commands or review. All operational actions go to
explicitly named eligible agents.

**Independent Codex reviewer.** The only exception is a separate, fresh, isolated, read-only GPT-6.3 Astra
instance dispatched by name with High reasoning and Standard speed, the default tier excluding Fast and priority
modes. It returns a verdict and findings in its reply only. It reads the supplied brief and pinned local artifacts,
with no secrets, live or production access, peer findings, file writes or operational actions. For docs-only reviews,
the artifacts may be verified immutable Git objects. Work requiring a checkout uses a separate exact detached
checkout. Follow the [review procedure](docs/development/agent-workflow.md#running-a-dual-review).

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
  the change and every fix round with the same requirements and full base and head SHAs, blind to each other.
