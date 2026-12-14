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
   estimating formulas, and AI agent access and permissions. Review the design before build and the resulting change.
3. Name Claude Opus 5.5 and GPT-6.2 Astra in the briefs. Do not use a CLI default model or an advisor model.
4. Give both reviewers identical requirements and the exact SHA range. Each verifies `git rev-parse HEAD` before
   reading. Reviewers are read-only, blind to each other through re-review, with no production access or secrets.
5. Findings carry id, severity, `file:line`, confidence and an actionable example. Verdicts are APPROVE, APPROVE WITH
   NITS or BLOCK.
6. A named agent that is neither reviewer nor author dispositions each finding as accepted, rejected or deferred with
   evidence, reason, owner and revisit. Unresolved material decisions go to Matt.
7. Re-review fixes with a reviewer independent of the author and of earlier reports. Finish with fresh independent
   verification and a release eligibility check.
