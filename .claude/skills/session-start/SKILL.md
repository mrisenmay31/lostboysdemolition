---
name: session-start
description: Lost Boys Demolition session start. Use when opening a working session, resuming after an interruption, or when asked where the project stands. Follows the manual procedure in docs/development/agent-workflow.md.
---

# Session start

This is an instructed manual step. Nothing runs it automatically. The full procedure is
[Session start](../../../docs/development/agent-workflow.md#session-start) in `docs/development/agent-workflow.md`.
Follow that page directly if this skill is unavailable.

Checklist

1. The advisor only orchestrates. A named eligible agent runs a read-only local inspection. Record machine, branch,
   exact `HEAD`, dirty status, worktrees and remote parity. Label parity **cached** or **verified**. No pull, revert,
   switch, reset or push without Matt's go.
2. Load these in order, starting with the model rules in `CLAUDE.md`, `docs/work/current-state.md`, `docs/2026-12-14-profitability-roadmap.md`,
   `BUILD_PLAN.md` → `## 30-day implementation plan`, the last three relevant `BUILD_LOG.md` entries. Fetch archives and
   backlog by need.
3. Send Matt the start report from the workflow page. Include scope, gaps, owned and blocked items, intended endpoint,
   named models per lane, approvals needed and a recovery plan.
4. Check Matt's dated direction and scope before reusing an earlier approval. Follow the workflow for
   standing authorization and interrupted state or log updates. New builds wait for plan approval.
