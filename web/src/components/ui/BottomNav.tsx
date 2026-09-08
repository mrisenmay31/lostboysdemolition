"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D1/D2; plan "Locked interfaces": "`BottomNav`" — a CLIENT
 * component using `usePathname` for the active state).
 *
 * Persistent 3-destination nav (Jobs / Estimates / New), replacing the
 * ad-hoc `<nav className="grid grid-cols-3 ...">` block that used to live
 * inline in `(app)/layout.tsx`. Active state is ink text + a small accent
 * bar under the label; inactive is muted — matching the mockup's `.step`
 * treatment reused here for the persistent nav (the mockup itself has no
 * literal bottom-nav markup since its phone shell only shows one wizard
 * step at a time, but this reuses the same "accent bar = current" language
 * from `.step .bar`/`Stepper`).
 *
 * `env(safe-area-inset-bottom)` padding keeps the labels clear of the home
 * indicator on notched phones — the mockup's `.phone` shell is a design
 * reference only, not a real device frame, so this app needs its own
 * safe-area handling.
 */
export interface BottomNavItem {
  href: string;
  label: string;
}

const DEFAULT_ITEMS: BottomNavItem[] = [
  { href: "/jobs", label: "Jobs" },
  { href: "/estimates", label: "Estimates" },
  { href: "/estimates/new", label: "New" },
];

/**
 * True on any wizard route — the wizard renders its own FIXED footer
 * (`EstimateWizard.tsx`'s `fixed inset-x-0 bottom-0` action bar), which
 * sits directly on top of this in-flow nav at full scroll (final fix
 * wave, Session 20, 2026-09-08, final-review.md Minor #5). Covers all
 * three wizard entry points: fresh create (`/estimates/new`), resuming a
 * saved draft (`/estimates/drafts/[id]`), and revising a parent estimate
 * (`/estimates/[id]/revise`) — exported as a pure helper so the route set
 * is inspectable/testable without mounting the component.
 */
export function shouldHideBottomNav(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === "/estimates/new" || pathname.startsWith("/estimates/new/")) return true;
  if (pathname === "/estimates/drafts" || pathname.startsWith("/estimates/drafts/")) return true;
  const segments = pathname.split("/").filter(Boolean);
  // /estimates/<id>/revise — a fixed 3-segment shape, not a prefix match,
  // so it can't accidentally swallow a differently-shaped future route
  // under /estimates/<id>/.
  if (segments.length === 3 && segments[0] === "estimates" && segments[2] === "revise") {
    return true;
  }
  return false;
}

/** Longest-prefix match so `/estimates/new` (itself an item) doesn't also
 *  light up the sibling `/estimates` item, and a route nested under either
 *  (e.g. `/estimates/[id]`) still highlights its own tab. Exported as a
 *  pure helper so behavior is inspectable without mounting the component. */
export function activeNavHref(
  pathname: string | null,
  items: readonly BottomNavItem[],
): string | null {
  if (!pathname) return null;
  const matches = items.filter(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  if (matches.length === 0) return null;
  return matches.reduce((best, item) =>
    item.href.length > best.href.length ? item : best,
  ).href;
}

export interface BottomNavProps {
  items?: BottomNavItem[];
}

export function BottomNav({ items = DEFAULT_ITEMS }: BottomNavProps) {
  const pathname = usePathname();
  // Final fix wave (Session 20, 2026-09-08, final-review.md Minor #5):
  // hidden outright on wizard routes — see shouldHideBottomNav's doc
  // comment. The wizard's own fixed footer is the only bottom action bar
  // on those routes.
  if (shouldHideBottomNav(pathname)) return null;
  const active = activeNavHref(pathname, items);

  return (
    <nav
      aria-label="Primary"
      className="grid"
      style={{
        gridTemplateColumns: `repeat(${items.length}, 1fr)`,
        borderTop: "1px solid var(--line)",
        background: "var(--surface)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      {items.map((item) => {
        const isActive = item.href === active;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className="flex h-14 flex-col items-center justify-center gap-1.5 text-xs font-semibold"
            style={{ color: isActive ? "var(--ink)" : "var(--muted)" }}
          >
            <span>{item.label}</span>
            <span
              aria-hidden="true"
              style={{
                width: 20,
                height: 3,
                borderRadius: 999,
                background: isActive ? "var(--accent)" : "transparent",
              }}
            />
          </Link>
        );
      })}
    </nav>
  );
}

export default BottomNav;
