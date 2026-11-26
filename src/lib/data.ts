// Deterministic synthetic B2B SaaS telemetry, reshaped by the global filters.
export type Range = "7d" | "30d" | "qtd";
export type Segment = "all" | "free" | "pro" | "enterprise";
export type Platform = "all" | "web" | "ios" | "android";
export interface Filters { range: Range; segment: Segment; platform: Platform; seed: number }

export const RANGE_LABEL: Record<Range, string> = { "7d": "Last 7 Days", "30d": "Last 30 Days", qtd: "Quarter to Date" };
export const SEGMENT_LABEL: Record<Segment, string> = { all: "All Users", free: "Free Tier", pro: "Pro Plan", enterprise: "Enterprise" };
export const PLATFORM_LABEL: Record<Platform, string> = { all: "All", web: "Web", ios: "iOS", android: "Android" };

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const hash = (f: Filters) => {
  const str = `${f.range}|${f.segment}|${f.platform}|${f.seed}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};

const segVol: Record<Segment, number> = { all: 1, free: 0.68, pro: 0.24, enterprise: 0.08 };
const platVol: Record<Platform, number> = { all: 1, web: 0.61, ios: 0.24, android: 0.15 };
const segQual: Record<Segment, number> = { all: 1, free: 0.78, pro: 1.18, enterprise: 1.36 };
const platQual: Record<Platform, number> = { all: 1, web: 1.04, ios: 0.97, android: 0.9 };
export const days = (r: Range) => (r === "7d" ? 7 : r === "30d" ? 30 : 86);

export function quality(f: Filters) { return segQual[f.segment] * platQual[f.platform]; }
export function volume(f: Filters) { return segVol[f.segment] * platVol[f.platform]; }

export function trend(f: Filters) {
  const r = rng(hash(f));
  const n = days(f.range);
  const base = 18400 * volume(f);
  const end = new Date("2026-11-25");
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(end); d.setDate(end.getDate() - (n - 1 - i));
    const weekday = d.getDay();
    const weekend = weekday === 0 || weekday === 6 ? 0.72 : 1;
    const growth = 1 + (i / n) * 0.09;
    const dau = Math.round(base * weekend * growth * (0.94 + r() * 0.1));
    const wau = Math.round(base * 2.55 * growth * (0.98 + r() * 0.03));
    const mau = Math.round(base * 4.9 * growth);
    return { date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), dau, wau, mau, stickiness: +(dau / mau * 100).toFixed(1) };
  });
}

export function kpis(f: Filters) {
  const t = trend(f);
  const r = rng(hash(f) + 7);
  const q = quality(f);
  const spark = (b: number, v: number) => Array.from({ length: 14 }, (_, i) => ({ i, v: +(b * (1 + i * 0.006) * (1 - v / 2 + r() * v)).toFixed(2) }));
  const last = t[t.length - 1]!.dau;
  const ret = Math.min(68, 31.4 * q);
  const conv = Math.min(32, 11.8 * q * (f.segment === "free" ? 0.55 : 1));
  const nrr = f.segment === "free" ? 96.2 : f.segment === "enterprise" ? 131.5 : 114.2 * Math.sqrt(q);
  return [
    { key: "dau", label: "Daily Active Users", value: last.toLocaleString(), delta: +(6.8 * (0.8 + r() * 0.4)).toFixed(1), spark: t.slice(-14).map((d, i) => ({ i, v: d.dau })) },
    { key: "ret", label: "D30 Retention Rate", value: `${ret.toFixed(1)}%`, delta: +(2.1 * q - 0.6).toFixed(1), spark: spark(ret, 0.08) },
    { key: "conv", label: "Trial-to-Paid Conversion", value: `${conv.toFixed(1)}%`, delta: +((q - 0.92) * 9).toFixed(1), spark: spark(conv, 0.12) },
    { key: "nrr", label: "Net Revenue Retention", value: `${nrr.toFixed(1)}%`, delta: +(nrr > 100 ? 3.4 : -1.8).toFixed(1), spark: spark(nrr, 0.03) },
  ];
}

export function features(f: Filters) {
  const q = quality(f);
  const r = rng(hash(f) + 3);
  const list = [
    ["Dashboards", 78, 1.9], ["Saved Reports", 64, 2.3], ["Slack Alerts", 51, 2.8], ["Team Invites", 47, 3.1],
    ["AI Templates", 38, 2.1], ["API Access", 22, 1.7], ["SSO / SCIM", 14, 1.4],
  ] as const;
  return list.map(([name, a, lift]) => ({
    name,
    adoption: +Math.min(97, a * (0.85 + q * 0.15) * (0.95 + r() * 0.1)).toFixed(1),
    retentionLift: +(lift * (0.9 + r() * 0.2)).toFixed(2),
  })).sort((x, y) => y.adoption - x.adoption);
}

export const FUNNEL_STAGES = ["Landing Page Visit", "Account Created", "Onboarding Completed", "Core Action Taken", "Upgraded to Paid"];
export const CHANNELS = { organic: "Organic Search", paid: "Paid Social" } as const;

export function funnel(f: Filters, channel?: keyof typeof CHANNELS) {
  const q = quality(f);
  const top = Math.round(142000 * volume(f) * (days(f.range) / 30) * (channel ? (channel === "organic" ? 0.46 : 0.31) : 1));
  const rates = channel === "paid" ? [0.19, 0.52, 0.58, 0.14] : channel === "organic" ? [0.27, 0.63, 0.69, 0.21] : [0.23, 0.58, 0.64, 0.18];
  const counts = [top];
  rates.forEach((rt, i) => counts.push(Math.round(counts[i]! * Math.min(0.95, rt * (i === 0 ? 1 : q)))));
  return FUNNEL_STAGES.map((stage, i) => ({
    stage, count: counts[i]!,
    stepConv: i === 0 ? 100 : (counts[i]! / counts[i - 1]!) * 100,
    overall: (counts[i]! / top) * 100,
    dropOff: i === 0 ? 0 : counts[i - 1]! - counts[i]!,
  }));
}

export const DROP_REASONS: Record<number, { reason: string; share: number }[]> = {
  1: [{ reason: "Bounced from pricing page", share: 41 }, { reason: "Signup form too long (7 fields)", share: 27 }, { reason: "No Google/SSO option", share: 19 }, { reason: "Other / unknown", share: 13 }],
  2: [{ reason: "Abandoned at data source connection", share: 44 }, { reason: "Skipped team invite step", share: 23 }, { reason: "Email verification never clicked", share: 21 }, { reason: "Other / unknown", share: 12 }],
  3: [{ reason: "No sample data to explore", share: 38 }, { reason: "Didn't find chart builder", share: 29 }, { reason: "Session timed out in setup", share: 17 }, { reason: "Other / unknown", share: 16 }],
  4: [{ reason: "Price above budget threshold", share: 36 }, { reason: "Free tier sufficient", share: 31 }, { reason: "Needed procurement approval", share: 22 }, { reason: "Other / unknown", share: 11 }],
};

export function cohorts(f: Filters) {
  const q = quality(f);
  const r = rng(hash(f) + 11);
  const start = new Date("2026-09-28");
  return Array.from({ length: 8 }, (_, c) => {
    const d = new Date(start); d.setDate(start.getDate() + c * 7);
    const size = Math.round(2400 * volume(f) * (0.9 + r() * 0.25));
    const quality = q * (0.92 + c * 0.018 + r() * 0.06);
    const weeks = Array.from({ length: 9 - c }, (_, w) =>
      w === 0 ? 100 : +Math.min(99, (100 * (0.22 + 0.5 * Math.exp(-w / 1.6))) * quality).toFixed(1));
    return { label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), size, weeks };
  });
}

export function retentionCurve(f: Filters) {
  const cs = cohorts(f);
  const best = topCohorts(cs);
  return Array.from({ length: 9 }, (_, w) => {
    const vals = cs.map((c) => c.weeks[w]).filter((v): v is number => v !== undefined);
    const row: Record<string, number | string> = { week: `W${w}`, average: +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) };
    best.forEach((b) => { if (b.weeks[w] !== undefined) row[b.label] = b.weeks[w]!; });
    return row;
  });
}
export function topCohortLabels(f: Filters) {
  return topCohorts(cohorts(f)).map((c) => c.label);
}

export const EXPERIMENTS = [
  { name: "One-Click SSO Onboarding", status: "Shipped", metric: "Account Created rate", guardrail: "Support tickets −3.1%", guardrailOk: true, lift: 12.4 },
  { name: "AI Template Suggestions", status: "Running", metric: "Core Action within 24h", guardrail: "Page load p95 +40ms", guardrailOk: true, lift: 8.7 },
  { name: "Annual Pricing Default", status: "Running", metric: "Trial-to-Paid conversion", guardrail: "Refund rate +1.9%", guardrailOk: false, lift: 5.2 },
  { name: "Guided Data Source Wizard", status: "Concluded", metric: "Onboarding Completed", guardrail: "Activation time −11%", guardrailOk: true, lift: -1.3 },
];

export function insights(f: Filters) {
  const q = quality(f);
  return [
    { title: "Onboarding speed predicts retention", body: `Users who complete onboarding step 3 within 24h show a ${(2.4 * Math.sqrt(q)).toFixed(1)}x higher 30-day retention rate.` },
    { title: "Data-source connection is the biggest leak", body: `${Math.round(44 / q * 0.9)}% of onboarding drop-offs abandon at the data source step — the top fix candidate for Q1.` },
    { title: "Collaboration drives stickiness", body: `Accounts that invite ≥3 teammates in week 1 retain at ${Math.min(88, 58 * q).toFixed(0)}% by week 8 vs ${(22 * q).toFixed(0)}% for solo accounts.` },
  ];
}

// Top performers = highest week-4 retention among cohorts old enough to have it.
function topCohorts(cs: ReturnType<typeof cohorts>) {
  return cs.filter((c) => c.weeks.length > 4).sort((a, b) => (b.weeks[4] ?? 0) - (a.weeks[4] ?? 0)).slice(0, 2);
}
