"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `Button({variant, size, ...})`).
 *
 * Mirrors the mockup's `.btn`/`.btn.primary` (radius 12px, bold text) with
 * two extra variants the wizard needs beyond primary/secondary: `quiet`
 * (the mockup's `.disclose` text-button treatment, e.g. "+ Break it down")
 * and `danger` (destructive actions — cancel job, discard draft — the
 * mockup has none, so this is a same-family extrapolation on the danger
 * token). `size="lg"` is the mockup's literal 50px `.btn` height (the
 * primary wizard actions in the bottom action bar); `size="md"` is 44px,
 * matching the segmented-control height for secondary/inline actions
 * elsewhere on the page.
 *
 * Fix round 1 (review finding): `size`'s DEFAULT depends on `variant`, not
 * a single fixed value — the mockup's `.btn.primary` is always 50px, so an
 * unspecified `size` on `variant="primary"` resolves to `"lg"`; every
 * other variant's unspecified `size` resolves to `"md"` (44px). Passing an
 * explicit `size` always wins over this variant-based default.
 *
 * Every color comes from a Tailwind utility generated off the tokens in
 * `globals.css`'s `@theme inline` block (`bg-accent`, `border-line`,
 * `text-ink`, …) — no hex here.
 */
export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
export type ButtonSize = "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "h-[44px] px-4 text-[15px]",
  lg: "h-[50px] px-5 text-[15px]",
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "border-accent bg-accent text-white",
  secondary: "border-line bg-surface text-ink",
  quiet: "border-transparent bg-transparent text-accent",
  danger: "border-danger bg-danger text-white",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size, className = "", type = "button", ...rest },
  ref,
) {
  const resolvedSize: ButtonSize = size ?? (variant === "primary" ? "lg" : "md");
  return (
    <button
      ref={ref}
      type={type}
      className={[
        "rounded-[12px] border font-bold transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-50",
        SIZE_CLASSES[resolvedSize],
        VARIANT_CLASSES[variant],
        className,
      ].join(" ")}
      {...rest}
    />
  );
});

export default Button;
