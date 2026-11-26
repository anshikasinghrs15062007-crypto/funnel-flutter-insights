import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Switch } from "@/components/ui/switch";
import { usePulse } from "@/components/pp/context";
import { PageHeader, Panel } from "@/components/pp/ui";
import { CHANNELS, DROP_REASONS, FUNNEL_STAGES, funnel } from "@/lib/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/funnel")({
  head: () => ({ meta: [{ title: "Funnel & Drop-off · ProductPulse" }, { name: "description", content: "Five-stage conversion funnel with step conversion, drop-off counts, segment comparison and drop-off reasons." }, { property: "og:title", content: "Funnel & Drop-off · ProductPulse" }, { property: "og:description", content: "Five-stage conversion funnel with step conversion, drop-off counts, segment comparison and drop-off reasons." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: FunnelPage,
});

type Row = ReturnType<typeof funnel>[number];
function FunnelBars({ rows, label, selected, onSelect, tone }: { rows: Row[]; label?: string; selected: number; onSelect: (i: number) => void; tone: string }) {
  return (
    <div className="flex-1 space-y-2">
      {label && <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label} · {rows[4]!.overall.toFixed(2)}% overall</p>}
      {rows.map((r, i) => (
        <div key={r.stage}>
          {i > 0 && <p className="py-1 pl-2 text-[11px] text-muted-foreground tabular">↓ {r.stepConv.toFixed(1)}% step · <span className="text-destructive">−{r.dropOff.toLocaleString()} dropped</span></p>}
          <button onClick={() => onSelect(i)} className={cn("group w-full rounded-md border p-2 text-left transition-colors", selected === i ? "border-primary bg-primary-soft" : "border-border hover:bg-muted")}>
            <div className="flex justify-between text-xs"><span className="font-medium">{r.stage}</span><span className="tabular text-muted-foreground">{r.count.toLocaleString()} · {r.overall.toFixed(1)}%</span></div>
            <div className="mt-1.5 h-2.5 rounded-full bg-muted"><div className={cn("h-full rounded-full transition-all duration-700", tone)} style={{ width: `${Math.max(r.overall, 1.5)}%` }} /></div>
          </button>
        </div>
      ))}
    </div>
  );
}

function FunnelPage() {
  const { filters } = usePulse();
  const [compare, setCompare] = useState(false);
  const [sel, setSel] = useState(2);
  const all = funnel(filters);
  const org = funnel(filters, "organic"); const paid = funnel(filters, "paid");
  const reasons = DROP_REASONS[sel];
  return (
    <>
      <PageHeader title="Funnel & Drop-off Analysis" desc="Click any stage to see why users leave before reaching it." />
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="Acquisition → Paid funnel" subtitle={`Overall conversion: ${all[4]!.overall.toFixed(2)}%`}
          action={<label className="flex items-center gap-2 text-xs font-medium">Compare Segments <Switch checked={compare} onCheckedChange={setCompare} /></label>}>
          {compare ? (
            <div className="flex flex-col gap-6 md:flex-row">
              <FunnelBars rows={org} label={CHANNELS.organic} selected={sel} onSelect={setSel} tone="bg-primary" />
              <FunnelBars rows={paid} label={CHANNELS.paid} selected={sel} onSelect={setSel} tone="bg-chart-4" />
            </div>
          ) : <FunnelBars rows={all} selected={sel} onSelect={setSel} tone="bg-primary" />}
        </Panel>
        <Panel title={`Drop-off into "${FUNNEL_STAGES[sel]}"`} subtitle={sel === 0 ? "Top of funnel" : `${all[sel]!.dropOff.toLocaleString()} users lost at this step`}>
          {reasons ? (
            <div className="space-y-3">
              {reasons.map((r) => (
                <div key={r.reason}>
                  <div className="flex justify-between text-xs"><span>{r.reason}</span><span className="font-semibold tabular">{r.share}%</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-destructive" style={{ width: `${r.share}%` }} /></div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular">≈ {Math.round(all[sel]!.dropOff * r.share / 100).toLocaleString()} users</p>
                </div>
              ))}
              {compare && <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground">Step conversion here: Organic {org[sel]!.stepConv.toFixed(1)}% vs Paid Social {paid[sel]!.stepConv.toFixed(1)}%</p>}
            </div>
          ) : <p className="text-sm text-muted-foreground">Landing visits are the funnel entry — select a later stage to see drop-off reasons.</p>}
        </Panel>
      </div>
      <Panel className="mt-4" title="Stage table">
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular">
            <thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-2">Stage</th><th className="text-right">Users</th><th className="text-right">Step conv.</th><th className="text-right">Overall conv.</th><th className="text-right">Drop-off</th></tr></thead>
            <tbody>{all.map((r) => <tr key={r.stage} className="border-b border-border last:border-0"><td className="py-2 font-medium">{r.stage}</td><td className="text-right">{r.count.toLocaleString()}</td><td className="text-right">{r.stepConv.toFixed(1)}%</td><td className="text-right">{r.overall.toFixed(2)}%</td><td className="text-right text-destructive">{r.dropOff ? `−${r.dropOff.toLocaleString()}` : "—"}</td></tr>)}</tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
