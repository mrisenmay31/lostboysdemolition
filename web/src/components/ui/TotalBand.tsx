import { currency, currency2, pct1 } from "@/lib/format";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D2; plan "Locked interfaces": `TotalBand({total, trueMarginPct,
 * hours, loads, breakdown, quotedPrice?})`).
 *
 * The mockup's `.band` — an inverted (dark) card carrying the single most
 * important number in the wizard, reused unchanged on both the Financial
 * step (calculated bid) and the Review step (same band, now aware of a
 * quote override). "How it adds up" is a native `<details>` disclosure
 * listing all seven pricing-engine outputs, in the same order the mockup
 * lists them.
 *
 * When `quotedPrice` is given and differs from `total` (to the cent), the
 * headline switches to the quoted figure and a "Quoted $X · calculated $Y"
 * line appears — the calculated number is never hidden, only demoted to a
 * sub-line, so a discount is always visible next to what it discounted
 * from.
 */
export interface TotalBandBreakdown {
  labor: number;
  dumpFees: number;
  otherJobCosts: number;
  overhead: number;
  profit: number;
  ccFee: number;
  total: number;
}

export interface TotalBandProps {
  total: number;
  trueMarginPct: number;
  hours: number;
  loads: number;
  breakdown: TotalBandBreakdown;
  /** When present and different from `total` (to the cent), this becomes
   *  the headline figure and a "Quoted $X · calculated $Y" sub-line
   *  appears. Equal to `total` (or omitted/null) renders exactly as
   *  before — no quote-override language shown. */
  quotedPrice?: number | null;
}

const BREAKDOWN_ROWS: ReadonlyArray<{
  key: keyof TotalBandBreakdown;
  label: string;
  strong?: boolean;
}> = [
  { key: "labor", label: "Labor" },
  { key: "dumpFees", label: "Dump fees" },
  { key: "otherJobCosts", label: "Other job costs" },
  { key: "overhead", label: "Overhead" },
  { key: "profit", label: "Profit" },
  { key: "ccFee", label: "Card fee 3.5%" },
  { key: "total", label: "Total bid", strong: true },
];

function centsEqual(a: number, b: number): boolean {
  return Math.round(a * 100) === Math.round(b * 100);
}

/** Same non-finite -> "—" placeholder rule as `format.ts`'s money
 *  formatters, applied to the sub-line's `hours`/`loads` counts (fix round
 *  1: these were rendered as raw `{hours}`/`{loads}` interpolations before,
 *  which would print "NaN hrs" for a non-finite input instead of the
 *  app's honest-placeholder convention). */
function formatQuantity(n: number): string {
  return Number.isFinite(n) ? String(n) : "—";
}

export function TotalBand({
  total,
  trueMarginPct,
  hours,
  loads,
  breakdown,
  quotedPrice,
}: TotalBandProps) {
  const hasQuoteOverride =
    typeof quotedPrice === "number" &&
    Number.isFinite(quotedPrice) &&
    !centsEqual(quotedPrice, total);
  const headline = hasQuoteOverride ? (quotedPrice as number) : total;

  return (
    <div className="rounded-[18px] bg-band px-[18px] pb-[14px] pt-4 text-white shadow-[var(--shadow)]">
      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-band-muted">
        Total bid
      </div>
      <div className="mt-0.5 text-[36px] font-extrabold leading-[1.05] tracking-[-0.045em] tabular-nums">
        {currency(headline)}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-band-muted">
        <span>
          true margin <b className="font-semibold text-band-good">{pct1(trueMarginPct)}</b>
        </span>
        <span>{formatQuantity(hours)} hrs</span>
        <span>{formatQuantity(loads)} loads</span>
        {hasQuoteOverride ? (
          <span>
            Quoted {currency(quotedPrice as number)} · calculated {currency(total)}
          </span>
        ) : null}
      </div>
      <details className="mt-2 border-t border-band-line pt-1.5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-band-muted [&::-webkit-details-marker]:hidden">
          <span>How it adds up</span>
          <span aria-hidden="true">▾</span>
        </summary>
        <dl className="mt-1.5 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
          {BREAKDOWN_ROWS.map((row) => (
            <BreakdownRow
              key={row.key}
              label={row.label}
              value={breakdown[row.key]}
              strong={row.strong}
            />
          ))}
        </dl>
      </details>
    </div>
  );
}

function BreakdownRow({
  label,
  value,
  strong,
}: {
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <>
      <dt className="text-band-muted">{label}</dt>
      <dd className={["m-0 text-right tabular-nums", strong ? "font-bold" : ""].join(" ")}>
        {currency2(value)}
      </dd>
    </>
  );
}

export default TotalBand;
