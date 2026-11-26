import { createFileRoute } from "@tanstack/react-router";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { usePulse } from "@/components/pp/context";
import { PageHeader, Panel, axis, tooltipStyle } from "@/components/pp/ui";
import { cohorts, retentionCurve, topCohortLabels } from "@/lib/data";

export const Route = createFileRoute("/retention")({
  head: () => ({ meta: [{ title: "Retention Cohorts · ProductPulse" }, { name: "description", content: "Weekly cohort retention heatmap from week 0 to week 8 with average vs top cohort retention curves." }, { property: "og:title", content: "Retention Cohorts · ProductPulse" }, { property: "og:description", content: "Weekly cohort retention heatmap from week 0 to week 8 with average vs top cohort retention curves." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Retention,
});

function Retention() {
  const { filters } = usePulse();
  const cs = cohorts(filters); const curve = retentionCurve(filters); const tops = topCohortLabels(filters);
  return (
    <>
      <PageHeader title="Retention Cohorts" desc="Share of each weekly signup cohort still active N weeks after signup." />
      <Panel title="Weekly cohort retention" subtitle="Darker = higher retention. Hover a cell for exact users.">
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-1 text-xs tabular">
            <thead><tr className="text-muted-foreground"><th className="text-left font-medium">Cohort</th><th className="text-right font-medium">Users</th>{Array.from({ length: 9 }, (_, w) => <th key={w} className="font-medium">W{w}</th>)}</tr></thead>
            <tbody>
              {cs.map((c) => (
                <tr key={c.label}>
                  <td className="whitespace-nowrap pr-2 font-medium">{c.label}</td>
                  <td className="pr-2 text-right text-muted-foreground">{c.size.toLocaleString()}</td>
                  {Array.from({ length: 9 }, (_, w) => {
                    const v = c.weeks[w];
                    if (v === undefined) return <td key={w} className="rounded bg-muted/40" />;
                    const alpha = Math.round(8 + (v / 100) * 92);
                    return (
                      <td key={w} title={`${Math.round(c.size * v / 100).toLocaleString()} users`} className="h-9 min-w-12 rounded text-center font-semibold transition-transform hover:scale-105"
                        style={{ background: `color-mix(in oklab, var(--primary) ${alpha}%, var(--card))`, color: v > 60 ? "var(--primary-foreground)" : "var(--foreground)" }}>
                        {v.toFixed(0)}%
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel className="mt-4" title="Retention curve" subtitle="Average across cohorts vs. the two top-performing cohorts (by W4 retention)">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="week" {...axis} /><YAxis {...axis} unit="%" domain={[0, 100]} />
              <Tooltip {...tooltipStyle} /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="average" name="Average" stroke="var(--muted-foreground)" strokeWidth={2.5} strokeDasharray="5 4" />
              {tops.map((l, i) => <Line key={l} type="monotone" dataKey={l} name={`Cohort ${l}`} stroke={i ? "var(--chart-2)" : "var(--chart-1)"} strokeWidth={2} connectNulls />)}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </>
  );
}
