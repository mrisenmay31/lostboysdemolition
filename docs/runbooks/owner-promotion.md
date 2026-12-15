# Owner promotion + Supabase Auth configuration runbook

> **⚠️ DORMANT while `OWNER_AUTH_ENABLED` is unset (Session 18, 2026-09-08):**
> the proxy, the `/jobs` layout gate, the `/` flip, and the forecast-override
> owner gate are all bypassed; `/` → `/jobs` for everyone. Set
> `OWNER_AUTH_ENABLED=true` in Vercel to re-arm; nothing below changes.

> **Reference note (2026-12-14).** §3 checks page gates only, on the `/jobs` routes. `/estimates` was left open in August as the estimator surface. That is not approval to keep financial data there, and the December 14 access review has not cleared it. §3 does not test server actions, and [current state](../work/current-state.md) records that the action checks are not enough. Step 1 of §3 sends a real sign-in email, so it is a sent message and not a read-only check. §4 is deferred per the [adoption checklist](../superpowers/plans/2026-09-02-adoption-sprint-checklist.md), so do not send an invite without Matt's approval. §2 records the August promotion and is not the pilot enrollment step. An owner role gives no app access by itself under the [pilot access plan](../work/2026-12-14-pilot-access-plan.md), which sets its own enrollment order in section 5. Direction is in the [December 14 roadmap](../2026-12-14-profitability-roadmap.md).

v2 Task 8a (Session 14, 2026-08-27). Run at the session's production gate,
each step on Matt's explicit go. Idempotent; re-runnable.

## 1. Supabase Auth configuration (dashboard, Matt or MCP-assisted)

Project `eiqqqwajmcpcwhvxxnhx` → Authentication → URL Configuration:

- **Site URL:** `https://lostboysdemolition.vercel.app`
- **Additional redirect URLs:**
  - `https://lostboysdemolition.vercel.app/auth/confirm`
  - `http://localhost:3000/auth/confirm` (moot for magic-link testing once the
    templates below pin `{{ .SiteURL }}` — kept for completeness)
- Before deploying, confirm `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` are present in Vercel's PRODUCTION env — if
  absent, the proxy throws on every matched route and `/` (the estimators'
  front door) 500s for everyone. The gate's post-deploy `/` → 307 curl is the
  backstop that would catch this.

Authentication → Sign In / Providers → Email: magic link enabled (default).
Signups are NOT disabled project-wide — the app passes
`shouldCreateUser: false` instead, so only dashboard-invited emails can
sign in. Note: Supabase's built-in email sender is rate-limited (a few
emails/hour) — fine for 1–2 owners; revisit (custom SMTP) before Task 8b
onboards foremen.

Authentication → Emails (email templates) — REQUIRED, sign-in dead-ends
without this:

- **Magic Link template:** replace the default `{{ .ConfirmationURL }}`
  link with:
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/`
- **Invite user template** (used for Dane later, §4): replace its link
  with:
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/`
- Why: the app's `/auth/confirm` route verifies `token_hash`+`type`
  server-side (the Supabase SSR pattern); the default
  `{{ .ConfirmationURL }}` flow never reaches it. `next` is pinned to `/`
  by the template — after sign-in an active owner lands on `/`, which
  routes to `/jobs` (the deep-link `next` passed at sign-in time is
  intentionally not round-tripped through the email; known accepted
  limitation).
- Verify after saving: request a magic link from `/auth/sign-in` and
  confirm the email's link points at
  `https://lostboysdemolition.vercel.app/auth/confirm?token_hash=...&type=email&next=/`.

## 2. Promote Matt (one-time, service-role)

Read first:

    select auth_user_id, display_name, role, active
    from public.workforce_profiles;

Expected: exactly one row — display_name 'matt' (lowercase — the backfill
derived it from the email local-part), role 'pending', active false. Then,
keyed on `auth_user_id` from the select above (display_name matching is
case-sensitive and was wrong in this runbook's first draft — a
`display_name = 'Matt'` predicate matches zero rows and silently no-ops):

    update public.workforce_profiles
    set role = 'owner', active = true, updated_at = now()
    where auth_user_id = '<auth_user_id from the select>' and role = 'pending';

Verify: re-run the select; expect role 'owner', active true. This is the
deferred Task 0B "owner promotion" step — the only service-role identity
write in the system.

**EXECUTED 2026-08-27 (Session 15 gate).** ⚠️ **Matt's owner sign-in email is
`matt@lostboysdemolition.com`, NOT `matt@ctaintegrity.com`** — the sole
`auth.users` row (created 2026-05-05, the May clock-in-era test user) carries
the client-domain address, and it is the row the Task 0B backfill profiled and
this runbook promoted. `matt@ctaintegrity.com` has no auth user, so
`shouldCreateUser: false` rejects it at sign-in (observed live during the
gate smoke; working as designed). **Matt ruled Session 15: keep
`matt@lostboysdemolition.com` as the owner sign-in address** — do not invite
the ctaintegrity address and do not edit the user's email.

## 3. Live smoke (read-only)

1. Matt: `/auth/sign-in` → email (`matt@lostboysdemolition.com` — see §2's
   warning) → tap the emailed link → lands `/`,
   which redirects to `/jobs`.
2. `/jobs`, `/jobs/JOB-1108`, `/jobs/exceptions` render with the
   "Signed in as Matt · Sign out" bar.
3. Incognito window: `/` → `/estimates`; `/jobs` → `/auth/sign-in?next=/jobs`;
   `/estimates` + the picker work exactly as before. Also check a DEEP link:
   `curl -sI https://lostboysdemolition.vercel.app/jobs/JOB-1108/costs` and
   assert the redirect `Location` carries `next=/jobs/JOB-1108/costs` — that
   distinguishes the proxy (deep `next`) from the layout fallback
   (`next=/jobs`), the only external signal the proxy is registered.
4. Sign out → `/` → `/estimates` again.

## 4. Dane, later (deferred by Matt's Session-14 ruling)

1. Dashboard → Authentication → Users → **Invite user** with Dane's email.
2. Dane opens the invite link → auth user created → `on_auth_user_created`
   inserts his `workforce_profiles` row (`pending`/`inactive`).
3. Repeat §2's update for Dane's row (match on his `auth_user_id`).
4. §3 smoke from Dane's phone.
