// Two-proportion z-test helpers for the A/B calculator.
export function normCdf(x: number): number {
  // Abramowitz-Stegun approximation of the standard normal CDF
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

export type Verdict = "Ship Variant" | "Keep Control" | "Needs More Sample Size";

export interface AbResult {
  crControl: number;
  crVariant: number;
  lift: number; // relative, %
  z: number;
  pValue: number;
  ciLow: number; // absolute diff, percentage points
  ciHigh: number;
  verdict: Verdict;
}

export function abTest(cv: number, cc: number, vv: number, vc: number, alpha = 0.05): AbResult {
  const p1 = cv > 0 ? cc / cv : 0;
  const p2 = vv > 0 ? vc / vv : 0;
  const pooled = cv + vv > 0 ? (cc + vc) / (cv + vv) : 0;
  const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / Math.max(cv, 1) + 1 / Math.max(vv, 1)));
  const z = sePooled > 0 ? (p2 - p1) / sePooled : 0;
  const pValue = 2 * (1 - normCdf(Math.abs(z)));
  const se = Math.sqrt((p1 * (1 - p1)) / Math.max(cv, 1) + (p2 * (1 - p2)) / Math.max(vv, 1));
  const diff = p2 - p1;
  const lift = p1 > 0 ? (diff / p1) * 100 : 0;
  let verdict: Verdict = "Needs More Sample Size";
  if (pValue < alpha) verdict = diff > 0 ? "Ship Variant" : "Keep Control";
  return {
    crControl: p1 * 100,
    crVariant: p2 * 100,
    lift,
    z,
    pValue,
    ciLow: (diff - 1.96 * se) * 100,
    ciHigh: (diff + 1.96 * se) * 100,
    verdict,
  };
}
