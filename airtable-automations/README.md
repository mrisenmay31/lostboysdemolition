# Airtable Scripting Automations

> ⚠️ **Mirror copy, accurate as of 2026-07-30 — and on the retirement path.**
>
> These files are a **snapshot**, not the source of truth. The live automations run inside the
> Airtable UI; drift between the base and this directory is **undetectable from the repo**, and
> nobody has re-verified them against the live base since 2026-07-30. Editing a file here changes
> nothing live.
>
> The path they serve — Fillout → the Jobs table's `Line Item 1/2/3` slots → Invoice Line Items →
> `airtable-job-completed` → Stripe — is what Phase B (estimate builder, shipped 2026-08-14) and
> Phase E (direct Stripe invoicing) replace. Airtable, Fillout, and these automations are all
> listed as "being retired" in `CLAUDE.md`.
>
> **Do not delete this directory while `airtable-job-completed` is still the invoicing path.** It
> is the only record of how invoice line items get built today.

> **Reference note (2026-12-14).** Airtable and Fillout keep running in parallel under the [December 14 roadmap](../docs/2026-12-14-profitability-roadmap.md), so these scripts stay in service and the pilot changes none of them. The direct-Stripe replacement named above (Phase E) is historical for the pilot, and the pilot has GHL issue customer invoices through Stripe. Deletion needs Matt's per-item approval. The approved release plan is the [pilot access plan](../docs/work/2026-12-14-pilot-access-plan.md), and current status is in [current state](../docs/work/current-state.md).

These scripts run **inside the Airtable UI**, not in this repo. They are stored here for
version control and review only — editing a file here does not change the live automation.

Recovered from the live base on 2026-07-30 via the Airtable API. Prior to that they existed
nowhere in git despite being referenced in `CLAUDE.md`.

**Base:** `apptzp0IclCaAtOk2` (Lost Boys Demolition)

| File | Automation name | ID | Trigger | Status |
|---|---|---|---|---|
| `create-line-items.js` | Create Invoice Line Items | `wflrlJo8fpwOdCCFv` | Record created → Jobs | deployed |
| `update-line-items.js` | Update Invoice Line Items on Job Edit | `wflqUwoKPt7wUF8ms` | Record updated → Jobs (12 watch fields) | deployed |

Both are wrapped in a conditional group gated on `Line Item 1` (`fldmDhTI8cv8DDhVd`) being
non-empty, and both take a single input variable `recordId` mapped to the trigger record ID.

## What they do

The Jobs table carries a denormalized 3-slot line-item pattern (`Line Item 1/2/3` ×
name/description/quantity/unit price = 12 fields), populated by the Fillout estimate form.
These scripts project those flat slots into child records in the **Invoice Line Items**
table (`tblTwK8K0HkyluBec`), which is what `airtable-job-completed` reads when building the
Stripe invoice.

- **Create** is idempotent: it exits early if the job already has linked line items.
- **Update** upserts by `Sort Order`, and **soft-deletes** cleared slots by setting
  `Include on Invoice = false` rather than deleting the record, preserving the audit trail.
  The edge function filters on that checkbox.
- A slot counts as valid if it has a **name**, even at $0 — zero-priced items still render
  their name and description on the invoice.

## To edit

Airtable Automations → open the automation → Run script step. Paste the updated script,
then **Test** and **Republish**. Mirror the change back into this file in the same commit.

## Note on the planned rebuild

This whole mechanism is slated for retirement. The 3-slot flat pattern is one of four
competing representations of line items in the base (flat slots, the `Invoice Line Items`
linked table, a redundant `Invoice Line Items 2` link, and a direct `Scope Library` link),
and it caps a job at three line items. The Postgres rebuild replaces it with a normalized
line-items table. Keep these scripts working until that lands.
