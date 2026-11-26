import { createFileRoute } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Lightbulb } from "lucide-react";
import { usePulse } from "@/components/pp/context";
import { Delta, PageHeader, Panel, axis, tooltipStyle } from "@/components/pp/ui";
import { features, insights, kpis, trend } from "@/lib/data";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Executive Overview · ProductPulse" }, { name: "description", content: "DAU, retention, conversion and NRR at a glance with stickiness trends and feature adoption." }, { property: "og:title", content: "Executive Overview · ProductPulse" }, { property: "og:description", content: "DAU, retention, conversion and NRR at a glance with stickiness trends and feature adoption." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Overview,
});

function Overview() {
  const { filters } = usePulse();
  const k = kpis(filters); const t = trend(filters); const fe = features(filters); const ins = insights(filters);
  const stick = (t.reduce((a, d) => a + d.stickiness, 0) / t.length).toFixed(1);
  return (
    <>
      <PageHeader title="Executive Overview" desc="Health of the product across engagement, retention and monetisation." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {k.map((m) => (
          <div key={m.key} className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between"><p className="text-xs font-medium text-muted-foreground">{m.label}</p><Delta v={m.delta} /></div>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular">{m.value}</p>
            <div className="mt-2 h-10">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={m.spark}><Area type="monotone" dataKey="v" stroke={m.delta >= 0 ? "var(--success)" : "var(--destructive)"} fill={m.delta >= 0 ? "var(--success-soft)" : "var(--danger-soft)"} strokeWidth={1.75} /><YAxis hide domain={["dataMin", "dataMax"]} /></AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="DAU vs WAU stickiness" subtitle={`Average DAU/MAU stickiness: ${stick}%`}>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={t}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" {...axis} minTickGap={24} />
                <YAxis yAxisId="u" {...axis} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <YAxis yAxisId="s" orientation="right" {...axis} unit="%" />
                <Tooltip {...tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line yAxisId="u" type="monotone" dataKey="wau" name="WAU" stroke="var(--chart-3)" strokeWidth={2} dot={false} />
                <Line yAxisId="u" type="monotone" dataKey="dau" name="DAU" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
                <Line yAxisId="s" type="monotone" dataKey="stickiness" name="Stickiness %" stroke="var(--chart-2)" strokeDasharray="4 3" strokeWidth={1.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Automated product insights" subtitle="Generated from current filters">
          <div className="space-y-3">
            {ins.map((i) => (
              <div key={i.title} className="flex gap-3 rounded-md bg-primary-soft p-3">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div><p className="text-sm font-semibold">{i.title}</p><p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{i.body}</p></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <Panel className="mt-4" title="Feature adoption matrix" subtitle="Adoption rate (% of active accounts) vs. D30 retention lift multiplier among adopters">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fe} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid stroke="var(--border)" horizontal={false} />
              <XAxis type="number" {...axis} />
              <YAxis type="category" dataKey="name" {...axis} width={110} />
              <Tooltip {...tooltipStyle} cursor={{ fill: "var(--muted)" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="adoption" name="Adoption %" fill="var(--chart-1)" radius={[0, 4, 4, 0]} barSize={12} />
              <Bar dataKey="retentionLift" name="Retention lift (x)" fill="var(--chart-2)" radius={[0, 4, 4, 0]} barSize={12} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </>
  );
}
