// ============================================================
// hotfix 2026-09-08, Session 20, Gate 4 finding #2: GHL doc 422 E.164 on
// the first human-typed phone (estimate 1431).
//
// GHL's POST /invoices/estimate requires contactDetails.phoneNo in E.164
// format ("+1234567890"). The CONTACT create endpoint accepts a bare
// number fine (untouched by this fix) — only the estimate-DOCUMENT push
// is strict. Every prior successful doc push used seeded "+1801555xxxx"
// test data, so this path was never exercised with a real, human-typed
// phone number until today.
//
// toE164Phone() is a pure, best-effort US-default normalizer. It is
// deliberately conservative: anything it can't confidently normalize
// returns null, and the caller (push.ts toDocContact()) falls back to the
// raw stored value rather than dropping the phone — a genuinely
// unnormalizable number should still reach GHL and fail loudly with its
// own 422 (logged), not be silently omitted.
// ============================================================

/**
 * Normalize a phone number to E.164 format, US-default.
 *
 * - null / undefined / blank -> null
 * - Already "+"-prefixed: keep if the remaining digit count is 8-15
 *   (E.164's max length), else null.
 * - Exactly 10 digits -> "+1" + digits.
 * - Exactly 11 digits starting with "1" -> "+" + digits.
 * - Anything else -> null.
 */
export function toE164Phone(raw: string | null | undefined): string | null {
  if (raw == null) return null;

  const trimmed = raw.trim();
  if (trimmed === "") return null;

  const hasLeadingPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/[^\d]/g, "");

  if (hasLeadingPlus) {
    if (digits.length >= 8 && digits.length <= 15) {
      return `+${digits}`;
    }
    return null;
  }

  if (digits.length === 10) {
    return `+1${digits}`;
  }

  if (digits.length === 11 && digits.startsWith("1")) {
    return `+${digits}`;
  }

  return null;
}
