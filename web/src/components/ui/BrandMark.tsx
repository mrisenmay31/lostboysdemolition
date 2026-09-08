/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D1/D2; spec §5: "`BrandMark` = striped accent square, a logo
 * placeholder").
 *
 * A deliberate placeholder — Lost Boys has no logo asset yet, so this is a
 * diagonally-striped accent square with "LB" standing in for one, exactly as
 * the approved mockup's `.logo` element (`docs/prototypes/2026-09-02-
 * estimate-builder-approved.html`). `title="Logo placeholder"` is load-
 * bearing: it is how a future session finds every spot this needs swapping
 * for a real mark.
 */
export interface BrandMarkProps {
  /** Edge length in px. Mockup default is 32 (the app-bar logo). */
  size?: number;
}

export function BrandMark({ size = 32 }: BrandMarkProps) {
  return (
    <div
      title="Logo placeholder"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        flex: "none",
        borderRadius: Math.round(size * 0.28),
        background:
          "repeating-linear-gradient(135deg, var(--accent) 0 4px, var(--accent-strong) 4px 8px)",
        color: "white",
        display: "grid",
        placeItems: "center",
        fontSize: Math.max(9, Math.round(size * 0.34)),
        fontWeight: 800,
        lineHeight: 1,
      }}
    >
      LB
    </div>
  );
}

export default BrandMark;
