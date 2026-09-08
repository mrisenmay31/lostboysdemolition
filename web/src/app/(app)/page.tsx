import { redirect } from "next/navigation";
import { getWorkforceSession, isActiveOwner } from "@/lib/workforce/profile";
import { isOwnerAuthEnabled } from "@/lib/workforce/authMode";

/**
 * `/` has no content of its own. v2 Task 8a flipped the home surface per
 * the 2026-08-25 BUILD_PLAN amendment: an authenticated ACTIVE OWNER
 * lands on the Job Dashboard; everyone else — anonymous visitors,
 * pending profiles, foremen — continues to the estimate list exactly as
 * before. The no-login estimator picker flow stays reachable with zero
 * behavior change for anyone without an owner session.
 *
 * DORMANT MODE (Estimate redesign, Session 18, 2026-09-08, plan task A1):
 * when `isOwnerAuthEnabled()` is false (the ruled default), `/` sends
 * EVERYONE to `/jobs` with no session read at all — the Job Dashboard is
 * the home surface for Dane and Jackson too now, per the redesign spec.
 * When the flag is `"true"`, behavior below is byte-for-byte what this
 * page did before the flag existed.
 */
export default async function RootPage() {
  if (!isOwnerAuthEnabled()) {
    redirect("/jobs");
  }

  const session = await getWorkforceSession();
  if (session.status === "authenticated" && isActiveOwner(session.profile)) {
    redirect("/jobs");
  }
  redirect("/estimates");
}
