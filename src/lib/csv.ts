import Papa from "papaparse";
export function parseCsv(text: string) {
  const res = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
  return { columns: res.meta.fields ?? [], rows: res.data, errors: res.errors };
}
export const SAMPLE_CSV = `user_id,signup_date,channel,plan,platform,sessions_30d,events_30d,mrr,retained_d30
${Array.from({ length: 240 }, (_, i) => {
  const ch = ["organic", "paid_social", "referral", "direct"][i % 4];
  const plan = i % 9 === 0 ? "enterprise" : i % 3 === 0 ? "pro" : "free";
  const pf = ["web", "web", "ios", "android"][(i * 7) % 4];
  const s = Math.round(4 + ((i * 37) % 41) * (plan === "free" ? 0.7 : 1.3));
  const mrr = plan === "enterprise" ? 1200 + (i % 7) * 150 : plan === "pro" ? 49 + (i % 3) * 20 : 0;
  const day = String(1 + (i % 28)).padStart(2, "0");
  return `u_${10000 + i},2026-10-${day},${ch},${plan},${pf},${i % 23 === 0 ? "" : s},${s * (8 + (i % 5))},${mrr},${s > 18 ? 1 : 0}`;
}).join("\n")}`;
