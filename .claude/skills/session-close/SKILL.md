---
name: session-close
description: Lost Boys Demolition session close. Use when wrapping up, before clearing context, or when asked to record where the work stands. Follows the manual procedure in docs/development/agent-workflow.md.
---

# Session close

This is an instructed manual step. Nothing runs it automatically. The full procedure is
[Session close](../../../docs/development/agent-workflow.md#session-close) in `docs/development/agent-workflow.md`.
Follow that page directly if this skill is unavailable.

Checklist

1. Collect a short report from each lane, then dispatch one named delegated writer. The advisor writes no files.
2. The writer reconciles against the latest `HEAD`, `docs/work/current-state.md` and `BUILD_LOG.md` before editing.
3. Record completed and staged work separately, test evidence with command and commit, approvals used, open findings,
   unresolved work, the resume action and the next endpoint.
4. Replace `docs/work/current-state.md` in place and append a `BUILD_LOG.md` entry. Keep memory to durable facts.
5. Use the location words Local, Committed, Pushed, Deployed, Verified live, Replay and Pending.
6. Commit owned files with a pathspec. Commit the log and current-state together when both change. Push only on Matt's go.
7. Complete the pre-release checklist before asking for Matt's release go. After his go, the named authorized
   executor performs the release and gathers applicable readbacks. The writer records the actual results and
   rollback status.
