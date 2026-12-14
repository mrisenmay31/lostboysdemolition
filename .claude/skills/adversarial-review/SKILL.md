---
name: adversarial-review
description: Lost Boys Demolition review gates and the dual adversarial review. Use when planning or running a review of a design, branch or release, or when a change touches financial, payroll, reconciliation, migration, authentication, estimating or agent-access areas. Follows docs/development/agent-workflow.md.
---

# Adversarial review

This is an instructed manual step. Nothing runs it automatically. The full procedure is
[Review gates](../../../docs/development/agent-workflow.md#review-gates) in `docs/development/agent-workflow.md`.
Follow that page directly if this skill is unavailable.

Checklist

1. Match the review to the risk. Simple docs-only work gets one independent spec and quality check. Policy and
   sensitive designs get the full gates.
2. The seven dual categories are financial calculations and forecasts, payroll and labor attribution, invoice and
   payment reconciliation, migrations and data integrity, authentication and financial permissions, automated
   estimating formulas, and AI agent access and permissions. Review the design before build, the resulting change and
   every fix round with both reviewers.
3. Name Claude Opus 5.5 and the independent Codex reviewer in the briefs. The Codex reviewer is a separate, fresh,
   isolated GPT-6.3 Astra instance named with High reasoning and Standard speed (the default tier, which excludes Fast
   and priority modes). Do not use a CLI default model. The advisor session never reviews or executes, even when a
   reviewer instance runs the same model, and Claude Fable 5.2 never reviews. GPT-6.2 Astra no longer serves as the
   Codex reviewer. GPT-6.3 Astra writes no files, including documentation, logs or memory, and takes no
   implementation, execution or verification work. When either named reviewer is unavailable, say so and wait
   for Matt's decision, with no implicit fallback.
4. Give both reviewers identical requirements and full base and head commit SHAs. Confirm both before reading.
   Fresh isolated docs-only reviewers may read only the supplied brief and verified immutable Git objects, using
   local read-only inspection to resolve and read them. Work requiring a checkout uses separate exact detached
   checkouts, with each head confirmed by `git rev-parse HEAD`. Keep mutable worktree files out of object-only
   reviews and keep peer reports, discussions, secrets and live access out of every review. Reviewers return a
   verdict and findings in their replies only. A named non-reviewer records stable reply references or the
   independent disposition table. Reviewers write no files and take no operational actions.
5. Findings carry id, severity, `file:line`, confidence and an actionable example. Verdicts are APPROVE, APPROVE WITH
   NITS or BLOCK.
6. A named agent that is neither reviewer nor author, and never an advisor, dispositions each finding as accepted,
   rejected or deferred, with evidence and reason. Every deferral needs an owner and a revisit date or trigger, and a
   deferred Major finding needs Matt's approval. Unresolved material decisions go to Matt.
7. Re-review fixes with reviewers independent of the author and of earlier reports. Dual-category fixes get both named
   reviewers again with identical requirements and fix ranges. Follow Fix re-review on the workflow page for
   private findings and verdicts. Finish with fresh independent verification and a release eligibility check.
