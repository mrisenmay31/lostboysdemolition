/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D1/D2). Barrel export for the shared UI primitive set — every
 * consumer lane (W/P/J) imports from `@/components/ui`, never from an
 * individual file, so this list is the actual locked interface surface.
 * D1 lands `BrandMark`/`BottomNav` (needed by the app shell); D2 adds the
 * rest of the primitives + the shared `healthTone` map.
 */
export { BrandMark, type BrandMarkProps } from "./BrandMark";
export { BottomNav, activeNavHref, type BottomNavItem, type BottomNavProps } from "./BottomNav";
