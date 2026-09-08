/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D1/D2). Barrel export for the shared UI primitive set — every
 * consumer lane (W/P/J) imports from `@/components/ui`, never from an
 * individual file, so this list is the actual locked interface surface.
 * D1 landed `BrandMark`/`BottomNav` (needed by the app shell); D2 adds the
 * rest of the primitives, `Pill`'s `PillTone`, and the shared `healthTone`
 * map (`Banner.tsx`).
 */
export { BrandMark, type BrandMarkProps } from "./BrandMark";
export {
  BottomNav,
  activeNavHref,
  type BottomNavItem,
  type BottomNavProps,
} from "./BottomNav";
export { Button, type ButtonProps, type ButtonVariant, type ButtonSize } from "./Button";
export { Field, type FieldProps } from "./Field";
export { Input, type InputProps } from "./Input";
export { Textarea, type TextareaProps } from "./Textarea";
export {
  SegmentedControl,
  type SegmentedControlProps,
  type SegmentedOption,
} from "./SegmentedControl";
export { ChipGroup, resolveChipClick, type ChipGroupProps, type ChipOption } from "./ChipGroup";
export { Card, type CardProps } from "./Card";
export { Pill, PILL_TONE_CLASSES, type PillProps, type PillTone } from "./Pill";
export { Banner, healthTone, type BannerProps } from "./Banner";
export { TotalBand, type TotalBandProps, type TotalBandBreakdown } from "./TotalBand";
export { Stepper, type StepperProps } from "./Stepper";
