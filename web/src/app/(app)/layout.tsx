import { BrandMark, BottomNav } from "@/components/ui";
import EstimatorChip from "./EstimatorChip";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D1).
 *
 * Shell for every route in this tool, restyled onto the ink/orange token
 * set (see `globals.css`) and the `BrandMark`/`BottomNav` primitives (D2).
 *
 * Identity here is still the estimator picker, not a login — that has not
 * changed. What HAS changed since the last time this comment was written:
 * owner auth (v2 Task 8a) goes DORMANT in this build, gated behind
 * `OWNER_AUTH_ENABLED` (default off; built by lane A1 this same session).
 * While the flag is unset, `/` routes everyone — including Matt — to
 * `/jobs`, exactly like every other visitor; there is no owner-vs-picker
 * branching left to describe in this file, so the nav below simply lists
 * the three destinations. If `OWNER_AUTH_ENABLED` is ever flipped back on,
 * the owner-gating this comment used to describe returns via `/jobs`'s own
 * layout and `proxy.ts` — this shell does not re-implement that check.
 */
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col" style={{ background: "var(--canvas)" }}>
      <header
        className="flex items-center gap-3 px-4 py-3"
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--line)",
        }}
      >
        <BrandMark size={32} />
        <h1
          className="flex-1"
          style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink)" }}
        >
          Lost Boys
        </h1>
        <EstimatorChip />
      </header>

      <main className="flex-1">{children}</main>

      <BottomNav />
    </div>
  );
}
