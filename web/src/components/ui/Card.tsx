import type { ReactNode } from "react";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `Card({title, children,
 * className})` — uppercase 12px muted title like the mockup's `.card h4`).
 *
 * `--radius` (14px) is a named theme token (`rounded-token`, exposed by
 * `globals.css`'s `@theme inline` as `--radius-token`), not a bare
 * `rounded-[14px]` — this is the one shape in the system meant to move as
 * a single value everywhere it's used.
 */
export interface CardProps {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Card({ title, children, className = "" }: CardProps) {
  return (
    <div
      className={["grid gap-3 rounded-token border border-line bg-surface p-3.5", className].join(
        " ",
      )}
    >
      {title ? (
        <h4 className="m-0 text-xs font-bold uppercase tracking-[0.06em] text-muted">{title}</h4>
      ) : null}
      {children}
    </div>
  );
}

export default Card;
