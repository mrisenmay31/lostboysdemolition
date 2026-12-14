# Lost Boys Demolition handoff

This file is a stable pointer. It carries no running status. Read these in order.

1. [CLAUDE.md](CLAUDE.md) or [AGENTS.md](AGENTS.md), including the "Model assignment and advisor policy" section.
   GPT-6.3 Astra and Claude Fable 5.2 are advisor-only and never edit files, run commands, fix, deploy or review.
2. [docs/development/agent-workflow.md](docs/development/agent-workflow.md), the manual procedures for session start,
   session close and review gates. Skill wrappers live in `.claude/skills/`.
3. `docs/work/current-state.md`, the one current state with the next endpoint, blocked items and evidence.
4. [docs/2026-12-14-profitability-roadmap.md](docs/2026-12-14-profitability-roadmap.md), the authoritative direction,
   and `BUILD_PLAN.md` under `## 30-day implementation plan`.
5. The last three relevant entries in [BUILD_LOG.md](BUILD_LOG.md).

Older material such as DISCOVERY_2026-07-31.md, SYSTEM_AUDIT_2026-07-30.md, `docs/superpowers/` and `docs/archive/`
is context to search on demand. The September 2026 handoff that used to live here is preserved in this file's git
history (`git log -- NEXT_SESSION_PROMPT.md`), and its open items are carried in current-state and the log.
