"use client";

import { forwardRef, type TextareaHTMLAttributes } from "react";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `Textarea` — forwarded ref, 16px
 * font, matching `Input`'s radius/border treatment). Mirrors the mockup's
 * `textarea.input` (auto height, `min-height:80px`, vertical resize only).
 */
export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className = "", rows = 3, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={[
        "min-h-[80px] w-full resize-y rounded-[11px] border border-line bg-surface px-3 py-2.5 text-[16px] text-ink",
        "focus:border-accent focus:outline-none",
        className,
      ].join(" ")}
      {...rest}
    />
  );
});

export default Textarea;
