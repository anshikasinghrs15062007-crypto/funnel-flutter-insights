import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { PageHeader, Panel, Delta } from "@/components/pp/ui";
import { EXPERIMENTS } from "@/lib/data";
import { abTest } from "@/lib/stats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/experiments")({
  head: () => ({ meta: [{ title: "A/B Experimentation Hub · ProductPulse" }, { name: "description", content: "Real-time statistical significance calculator and active product experiments with guardrail metrics." }, { property: "og:title", content: "A/B Experimentation Hub · ProductPulse" }, { property: "og:description", content: "Real-time statistical significance calculator and active product experiments with guardrail metrics." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Experiments,
});

function Field({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (n: number) => void }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-muted-foreground">{label}</label>
        <Input type="number" min={0} value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} className="h-7 w-28 text-right text-xs tabular" aria-label={label} />
      </div>
      <Slider value={[Math.min(value, max)]} max={max} step={1} onValueChange={(v) => onChange(v[0] ?? 0)} />
    </div>
  );
}

function Experiments() {
  const [cv, setCv] = useState(12000); const [cc, setCc] = useState(960);
  const [vv, setVv] = useState(12000); const [vc, setVc] = useState(1080);
  const r = abTest(cv, Math.min(cc, cv), vv, Math.min(vc, vv));
  const tone = r.verdict === "Ship Variant" ? "bg-success-soft text-success border-success" : r.verdict === "Keep Control" ? "bg-danger-soft text-destructive border-destructive" : "bg-warning-soft text-foreground border-warning";
  const stat = (l: string, v: string) => <div className="rounded-md border border-border p-3"><p className="text-[11px] text-muted-foreground">{l}</p><p className="mt-1 text-lg font-bold tabular">{v}</p></div>;
  return (
    <>
      <PageHeader title="A/B Experimentation Hub" desc="Two-proportion z-test, two-sided, α = 0.05." />
      <div className="grid gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-2" title="Significance calculator">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Control</p>
            <Field label="Visitors" value={cv} max={50000} onChange={setCv} />
            <Field label="Conversions" value={cc} max={Math.max(cv, 1)} onChange={setCc} />
            <p className="pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Variant</p>
            <Field label="Visitors" value={vv} max={50000} onChange={setVv} />
            <Field label="Conversions" value={vc} max={Math.max(vv, 1)} onChange={setVc} />
          </div>
        </Panel>
        <Panel className="xl:col-span-3" title="Result">
          <div className={cn("mb-4 rounded-lg border-l-4 p-4", tone)}>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Decision</p>
            <p className="text-2xl font-extrabold">{r.verdict}</p>
            <p className="mt-1 text-xs text-muted-foreground">{r.verdict === "Needs More Sample Size" ? "Difference is not statistically significant at 95% confidence — keep the test running." : `Significant at 95% confidence (p = ${r.pValue < 0.0001 ? "<0.0001" : r.pValue.toFixed(4)}).`}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {stat("Control CR", `${r.crControl.toFixed(2)}%`)}
            {stat("Variant CR", `${r.crVariant.toFixed(2)}%`)}
            {stat("Relative lift", `${r.lift >= 0 ? "+" : ""}${r.lift.toFixed(2)}%`)}
            {stat("Z-score", r.z.toFixed(3))}
            {stat("p-value", r.pValue < 0.0001 ? "<0.0001" : r.pValue.toFixed(4))}
            {stat("95% CI (abs. diff)", `[${r.ciLow.toFixed(2)}, ${r.ciHigh.toFixed(2)}] pp`)}
          </div>
        </Panel>
      </div>
      <Panel className="mt-4" title="Active experiments">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-2">Experiment</th><th>Status</th><th>Primary metric</th><th>Guardrail impact</th><th className="text-right">Lift</th></tr></thead>
            <tbody>
              {EXPERIMENTS.map((e) => (
                <tr key={e.name} className="border-b border-border last:border-0">
                  <td className="py-3 font-medium">{e.name}</td>
                  <td><span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", e.status === "Running" ? "bg-primary-soft text-primary" : e.status === "Shipped" ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>{e.status}</span></td>
                  <td className="text-muted-foreground">{e.metric}</td>
                  <td className={e.guardrailOk ? "text-success" : "text-destructive"}>{e.guardrailOk ? "✓ " : "⚠ "}{e.guardrail}</td>
                  <td className="text-right"><Delta v={e.lift} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
