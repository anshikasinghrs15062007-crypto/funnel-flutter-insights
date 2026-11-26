import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpDown, Play, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePulse } from "@/components/pp/context";
import { PageHeader, Panel, axis, tooltipStyle } from "@/components/pp/ui";
import { parseCsv } from "@/lib/csv";

export const Route = createFileRoute("/explorer")({
  head: () => ({ meta: [{ title: "SQL & Event Explorer · ProductPulse" }, { name: "description", content: "Analyst workbench with preset SQL queries, sortable results and an automatic CSV profiler." }, { property: "og:title", content: "SQL & Event Explorer · ProductPulse" }, { property: "og:description", content: "Analyst workbench with preset SQL queries, sortable results and an automatic CSV profiler." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Explorer,
});

type Table = { columns: string[]; rows: (string | number)[][] };
const PRESETS: { name: string; sql: string; result: Table }[] = [
  { name: "D7 Retention by Acquisition Channel", sql: `WITH cohort AS (
  SELECT user_id, channel, DATE(signup_at) AS signup_day
  FROM users WHERE signup_at >= CURRENT_DATE - 60
)
SELECT c.channel,
       COUNT(DISTINCT c.user_id) AS signups,
       COUNT(DISTINCT e.user_id) AS retained_d7,
       ROUND(100.0 * COUNT(DISTINCT e.user_id) / COUNT(DISTINCT c.user_id), 1) AS d7_retention_pct
FROM cohort c
LEFT JOIN events e ON e.user_id = c.user_id
  AND DATE(e.ts) = c.signup_day + 7
GROUP BY 1 ORDER BY d7_retention_pct DESC;`, result: { columns: ["channel", "signups", "retained_d7", "d7_retention_pct"], rows: [["referral", 3120, 1529, 49.0], ["organic_search", 9844, 4232, 43.0], ["direct", 5210, 2032, 39.0], ["paid_search", 4380, 1446, 33.0], ["paid_social", 6075, 1640, 27.0]] } },
  { name: "Identify Power Users via Window Functions", sql: `SELECT user_id, plan, events_30d, active_days,
       NTILE(100) OVER (ORDER BY events_30d) AS pct_rank,
       RANK() OVER (PARTITION BY plan ORDER BY events_30d DESC) AS rank_in_plan
FROM (
  SELECT user_id, plan, COUNT(*) AS events_30d,
         COUNT(DISTINCT DATE(ts)) AS active_days
  FROM events JOIN users USING (user_id)
  WHERE ts >= CURRENT_DATE - 30 GROUP BY 1, 2
) t
QUALIFY pct_rank >= 95 ORDER BY events_30d DESC LIMIT 8;`, result: { columns: ["user_id", "plan", "events_30d", "active_days", "pct_rank", "rank_in_plan"], rows: [["u_10482", "enterprise", 4821, 30, 100, 1], ["u_11903", "pro", 4410, 29, 100, 1], ["u_10077", "enterprise", 4102, 30, 100, 2], ["u_12214", "pro", 3876, 28, 99, 2], ["u_10931", "free", 3512, 27, 99, 1], ["u_11450", "enterprise", 3390, 26, 98, 3], ["u_12871", "pro", 3105, 27, 97, 3], ["u_10219", "free", 2988, 25, 96, 2]] } },
  { name: "Weekly Feature Adoption Funnel", sql: `SELECT DATE_TRUNC('week', ts) AS week,
       COUNT(DISTINCT user_id) FILTER (WHERE event = 'dashboard_created') AS dashboards,
       COUNT(DISTINCT user_id) FILTER (WHERE event = 'report_saved') AS reports,
       COUNT(DISTINCT user_id) FILTER (WHERE event = 'alert_configured') AS alerts
FROM events WHERE ts >= CURRENT_DATE - 42
GROUP BY 1 ORDER BY 1;`, result: { columns: ["week", "dashboards", "reports", "alerts"], rows: [["2026-10-19", 6120, 4870, 3010], ["2026-10-26", 6344, 5022, 3188], ["2026-11-02", 6512, 5190, 3305], ["2026-11-09", 6790, 5420, 3561], ["2026-11-16", 7055, 5688, 3790], ["2026-11-23", 7210, 5871, 3942]] } },
];

function Explorer() {
  const { dataset, setDataset } = usePulse();
  const [sql, setSql] = useState(PRESETS[0]!.sql);
  const [result, setResult] = useState<Table | null>(null);
  const [meta, setMeta] = useState("");
  const [err, setErr] = useState("");
  const [sort, setSort] = useState<{ i: number; asc: boolean } | null>(null);

  const run = () => {
    const t0 = performance.now(); setErr(""); setSort(null);
    const preset = PRESETS.find((p) => p.sql.trim() === sql.trim());
    let out: Table | null = preset?.result ?? null;
    if (!out) {
      const m = sql.trim().match(/^select\s+(.+?)\s+from\s+dataset(?:\s+limit\s+(\d+))?\s*;?$/is);
      if (m && dataset) {
        const cols = m[1]!.trim() === "*" ? dataset.columns : m[1]!.split(",").map((c) => c.trim());
        const bad = cols.find((c) => !dataset.columns.includes(c));
        if (bad) { setErr(`Unknown column "${bad}". Available: ${dataset.columns.join(", ")}`); setResult(null); return; }
        out = { columns: cols, rows: dataset.rows.slice(0, Number(m[2] ?? 100)).map((r) => cols.map((c) => r[c] ?? "")) };
      } else {
        setErr(dataset ? "This simulated engine runs the 3 presets, or: SELECT col1, col2 FROM dataset LIMIT 50" : "This simulated engine runs the 3 presets. Load a CSV to also query it with: SELECT * FROM dataset LIMIT 50");
        setResult(null); return;
      }
    }
    setResult(out);
    setMeta(`${out.rows.length} rows · ${(performance.now() - t0 + (preset ? 38 + sql.length / 12 : 4)).toFixed(0)} ms`);
  };
  const rows = useMemo(() => {
    if (!result || !sort) return result?.rows ?? [];
    return [...result.rows].sort((a, b) => {
      const x = a[sort.i]!, y = b[sort.i]!; const nx = Number(x), ny = Number(y);
      const c = !isNaN(nx) && !isNaN(ny) ? nx - ny : String(x).localeCompare(String(y));
      return sort.asc ? c : -c;
    });
  }, [result, sort]);

  return (
    <>
      <PageHeader title="SQL & Event Explorer" desc="Analyst workbench — run preset queries or profile your own CSV." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Query editor" action={<Button size="sm" onClick={run}><Play className="h-3.5 w-3.5" /> Run Query</Button>}>
          <div className="mb-3 flex flex-wrap gap-2">
            {PRESETS.map((p) => <button key={p.name} onClick={() => { setSql(p.sql); setResult(null); setErr(""); }} className={"rounded-md border px-2.5 py-1 text-xs font-medium " + (sql === p.sql ? "border-primary bg-primary-soft text-primary" : "border-border hover:bg-muted")}>{p.name}</button>)}
          </div>
          <Textarea value={sql} onChange={(e) => setSql(e.target.value)} spellCheck={false} className="h-72 resize-none bg-muted/50 font-mono text-xs leading-relaxed" onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run(); }} />
          <p className="mt-2 text-[11px] text-muted-foreground">⌘/Ctrl + Enter to run</p>
        </Panel>
        <Panel title="Results" subtitle={result ? meta : "Run a query to see results"}>
          {err && <p className="rounded-md bg-danger-soft p-3 text-xs text-destructive">{err}</p>}
          {result && (
            <div className="max-h-[22rem] overflow-auto">
              <table className="w-full text-xs tabular">
                <thead className="sticky top-0 bg-card"><tr className="border-b border-border">{result.columns.map((c, i) => (
                  <th key={c} className="py-2 pr-3 text-left font-semibold"><button className="inline-flex items-center gap-1 hover:text-primary" onClick={() => setSort({ i, asc: sort?.i === i ? !sort.asc : false })}>{c}<ArrowUpDown className="h-3 w-3 opacity-50" /></button></th>
                ))}</tr></thead>
                <tbody>{rows.map((r, ri) => <tr key={ri} className="border-b border-border last:border-0">{r.map((v, i) => <td key={i} className="py-1.5 pr-3 font-mono">{String(v)}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
      <CsvProfiler dataset={dataset} onLoad={setDataset} />
    </>
  );
}

function CsvProfiler({ dataset, onLoad }: { dataset: ReturnType<typeof usePulse>["dataset"]; onLoad: ReturnType<typeof usePulse>["setDataset"] }) {
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  const [col, setCol] = useState<string>("");
  const profile = useMemo(() => dataset?.columns.map((c) => {
    const vals = dataset.rows.map((r) => (r[c] ?? "").trim());
    const present = vals.filter((v) => v !== "");
    const nums = present.map(Number).filter((n) => !isNaN(n));
    const numeric = present.length > 0 && nums.length === present.length;
    return { name: c, nulls: vals.length - present.length, unique: new Set(present).size, numeric, avg: numeric ? nums.reduce((a, b) => a + b, 0) / nums.length : null, min: numeric ? Math.min(...nums) : null, max: numeric ? Math.max(...nums) : null, values: present };
  }) ?? [], [dataset]);
  const active = profile.find((p) => p.name === col) ?? profile.find((p) => p.numeric) ?? profile[0];
  const dist = useMemo(() => {
    if (!active) return [];
    if (active.numeric && active.unique > 12) {
      const nums = active.values.map(Number); const min = active.min!, max = active.max!; const bins = 10; const w = (max - min) / bins || 1;
      const out = Array.from({ length: bins }, (_, i) => ({ bucket: `${(min + i * w).toFixed(0)}`, count: 0 }));
      nums.forEach((n) => { out[Math.min(bins - 1, Math.floor((n - min) / w))]!.count++; });
      return out;
    }
    const m = new Map<string, number>(); active.values.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([bucket, count]) => ({ bucket, count }));
  }, [active]);

  return (
    <Panel className="mt-4" title="CSV profiler" subtitle={dataset ? `${dataset.name} · ${dataset.rows.length.toLocaleString()} rows · ${dataset.columns.length} columns` : "Upload a CSV to auto-profile columns"}
      action={<Button size="sm" variant="outline" onClick={() => ref.current?.click()}><Upload className="h-3.5 w-3.5" /> Upload CSV</Button>}>
      <input ref={ref} type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
        if (f.size > 20_000_000) { setErr("File is over 20 MB."); return; }
        const p = parseCsv(await f.text());
        if (!p.columns.length || !p.rows.length) { setErr("No header row or data rows found."); return; }
        setErr(""); setCol(""); onLoad({ name: f.name, columns: p.columns, rows: p.rows });
      }} />
      {err && <p className="mb-3 text-sm text-destructive">{err}</p>}
      {!dataset ? (
        <button onClick={() => ref.current?.click()} className="w-full rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground hover:border-primary hover:bg-accent">Drop in any .csv — or use "Upload CSV / Load Sample" in the top bar</button>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-xs tabular">
              <thead className="sticky top-0 bg-card"><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2">Column</th><th>Type</th><th className="text-right">Nulls</th><th className="text-right">Unique</th><th className="text-right">Avg</th></tr></thead>
              <tbody>{profile.map((p) => (
                <tr key={p.name} onClick={() => setCol(p.name)} className={"cursor-pointer border-b border-border last:border-0 hover:bg-muted " + (active?.name === p.name ? "bg-primary-soft" : "")}>
                  <td className="py-1.5 font-mono font-medium">{p.name}</td><td className="text-muted-foreground">{p.numeric ? "numeric" : "text"}</td>
                  <td className={"text-right " + (p.nulls ? "text-destructive" : "")}>{p.nulls}</td><td className="text-right">{p.unique}</td>
                  <td className="text-right">{p.avg !== null ? p.avg.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "—"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold">Distribution</p>
              <Select value={active?.name ?? ""} onValueChange={setCol}><SelectTrigger className="h-7 w-44 text-xs"><SelectValue /></SelectTrigger><SelectContent>{profile.map((p) => <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>)}</SelectContent></Select>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dist}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="bucket" {...axis} interval={0} angle={-25} textAnchor="end" height={50} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tooltipStyle} cursor={{ fill: "var(--muted)" }} /><Bar dataKey="count" fill="var(--chart-1)" radius={[4, 4, 0, 0]} /></BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
