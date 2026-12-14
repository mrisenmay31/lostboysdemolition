# Agent instructions

Read [CLAUDE.md](CLAUDE.md) first. It holds the project instructions for every provider.

The authoritative model policy is the "Model assignment and advisor policy" section under Standing
Instructions in CLAUDE.md. Apply it in full.

**Hard advisor boundary.** GPT-6.3 Astra and Claude Fable 5.2 are strictly advisor-only in every role,
including as a parent, a child, a retry, an emergency and a fallback. They never write or edit code or
project files, run commands or tests, apply fixes, migrations or deployments, take production actions
or perform adversarial reviews. All execution goes to explicitly named eligible agents.
