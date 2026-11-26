import { useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Activity, BookOpen, Briefcase, Database, Download, FlaskConical, Filter, Grid3x3, LayoutDashboard, Menu, Upload, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PulseProvider, usePulse } from "./context";
import { CaseStudy } from "./CaseStudy";
import { PLATFORM_LABEL, RANGE_LABEL, SEGMENT_LABEL, kpis, insights, funnel, type Platform, type Range, type Segment } from "@/lib/data";
import { parseCsv, SAMPLE_CSV } from "@/lib/csv";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Executive Overview", icon: LayoutDashboard },
  { to: "/funnel", label: "Funnel & Drop-off", icon: Filter },
  { to: "/retention", label: "Retention Cohorts", icon: Grid3x3 },
  { to: "/experiments", label: "A/B Experimentation", icon: FlaskConical },
  { to: "/explorer", label: "SQL & Event Explorer", icon: Database },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return <PulseProvider><Shell>{children}</Shell></PulseProvider>;
}

function Shell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [mobileNav, setMobileNav] = useState(false);
  const [glossary, setGlossary] = useState(false);
  const { setCaseOpen } = usePulse();
  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className={cn("fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-border bg-sidebar transition-transform lg:translate-x-0", mobileNav ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex h-14 items-center gap-2 border-b border-border px-5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground"><Activity className="h-4 w-4" /></div>
          <span className="text-[15px] font-extrabold tracking-tight">ProductPulse</span>
          <button className="ml-auto lg:hidden" onClick={() => setMobileNav(false)} aria-label="Close menu"><X className="h-4 w-4" /></button>
        </div>
        <nav className="flex-1 space-y-0.5 p-3">
          <p className="px-2 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Analytics</p>
          {NAV.map((n) => {
            const active = path === n.to;
            return (
              <Link key={n.to} to={n.to} onClick={() => setMobileNav(false)}
                className={cn("flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors", active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-muted")}>
                <n.icon className="h-4 w-4" />{n.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 border-t border-border p-3">
          <button onClick={() => setCaseOpen(true)} className="flex w-full items-center gap-2.5 rounded-md bg-primary px-3 py-2.5 text-left text-sm font-semibold text-primary-foreground hover:bg-primary/90">
            <Briefcase className="h-4 w-4" /> Case Study Mode
          </button>
          <button onClick={() => setGlossary(true)} className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted">
            <BookOpen className="h-4 w-4" /> Methodology & Glossary
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        <TopBar onMenu={() => setMobileNav(true)} />
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-6">{children}</main>
        <footer className="border-t border-border px-6 py-4 text-xs text-muted-foreground">
          ProductPulse · Synthetic B2B SaaS telemetry for demonstration ·{" "}
          <button className="font-medium text-primary hover:underline" onClick={() => setGlossary(true)}>Methodology & Metrics Glossary</button>
        </footer>
      </div>
      <Glossary open={glossary} onOpenChange={setGlossary} />
      <CaseStudy />
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { filters, setFilters } = usePulse();
  const [upload, setUpload] = useState(false);
  const exportSummary = () => {
    const k = kpis(filters); const ins = insights(filters); const f = funnel(filters);
    const txt = [
      "PRODUCTPULSE — EXECUTIVE SUMMARY",
      `Filters: ${RANGE_LABEL[filters.range]} · ${SEGMENT_LABEL[filters.segment]} · Platform: ${PLATFORM_LABEL[filters.platform]}`,
      `Generated: ${new Date().toLocaleString()}`, "",
      "KEY METRICS", ...k.map((x) => `- ${x.label}: ${x.value} (${x.delta >= 0 ? "+" : ""}${x.delta}% vs prior period)`), "",
      "FUNNEL", ...f.map((s) => `- ${s.stage}: ${s.count.toLocaleString()} (step ${s.stepConv.toFixed(1)}%, overall ${s.overall.toFixed(2)}%)`), "",
      "INSIGHTS", ...ins.map((i, n) => `${n + 1}. ${i.title} — ${i.body}`),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([txt], { type: "text/plain" }));
    const a = document.createElement("a"); a.href = url; a.download = "productpulse-executive-summary.txt"; a.click(); URL.revokeObjectURL(url);
  };
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-border bg-card/90 px-4 py-2.5 backdrop-blur md:px-6">
      <button className="lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
      <FilterSelect label="Date range" value={filters.range} options={RANGE_LABEL} onChange={(v) => setFilters({ ...filters, range: v as Range })} />
      <FilterSelect label="Segment" value={filters.segment} options={SEGMENT_LABEL} onChange={(v) => setFilters({ ...filters, segment: v as Segment })} />
      <FilterSelect label="Platform" value={filters.platform} options={PLATFORM_LABEL} onChange={(v) => setFilters({ ...filters, platform: v as Platform })} />
      <div className="ml-auto flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setUpload(true)}><Upload className="h-4 w-4" /> Upload CSV / Load Sample</Button>
        <Button size="sm" onClick={exportSummary}><Download className="h-4 w-4" /> Export Executive Summary</Button>
      </div>
      <UploadDialog open={upload} onOpenChange={setUpload} />
    </header>
  );
}

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-8 w-auto min-w-[150px] gap-1.5 bg-card text-xs" aria-label={label}>
        <span className="text-muted-foreground">{label}:</span><SelectValue />
      </SelectTrigger>
      <SelectContent>{Object.entries(options).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function UploadDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (b: boolean) => void }) {
  const { setDataset, filters, setFilters } = usePulse();
  const nav = useNavigate();
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  const load = (name: string, text: string) => {
    const p = parseCsv(text);
    if (!p.columns.length || !p.rows.length) { setErr("That file has no header row or no data rows."); return; }
    setDataset({ name, columns: p.columns, rows: p.rows });
    onOpenChange(false); setErr("");
    nav({ to: "/explorer" });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Load data</DialogTitle>
          <DialogDescription>Upload any CSV to profile it in the Event Explorer, or load the sample user dataset (also re-samples dashboard telemetry).</DialogDescription>
        </DialogHeader>
        <input ref={ref} type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          if (f.size > 20_000_000) { setErr("File is over 20 MB — please upload a smaller sample."); return; }
          load(f.name, await f.text()); e.target.value = "";
        }} />
        <div className="grid gap-3 sm:grid-cols-2">
          <button onClick={() => ref.current?.click()} className="rounded-lg border border-dashed border-border p-5 text-left hover:border-primary hover:bg-accent">
            <Upload className="mb-2 h-5 w-5 text-primary" /><p className="text-sm font-semibold">Upload CSV</p><p className="text-xs text-muted-foreground">Up to 20 MB, header row required</p>
          </button>
          <button onClick={() => { setFilters({ ...filters, seed: filters.seed + 1 }); load("sample_users.csv", SAMPLE_CSV); }} className="rounded-lg border border-border p-5 text-left hover:border-primary hover:bg-accent">
            <Database className="mb-2 h-5 w-5 text-primary" /><p className="text-sm font-semibold">Load Sample Dataset</p><p className="text-xs text-muted-foreground">240 users · 9 columns</p>
          </button>
        </div>
        {err && <p className="text-sm text-destructive">{err}</p>}
      </DialogContent>
    </Dialog>
  );
}

const TERMS = [
  ["DAU/MAU Stickiness", "Average daily active users divided by monthly active users. Measures how habit-forming the product is; 20%+ is strong for B2B SaaS, 50%+ is exceptional."],
  ["Cohort Retention", "Share of users from a signup cohort (here, weekly) still active N weeks later. Cohorting isolates product changes from growth-driven volume swings."],
  ["Guardrail Metrics", "Metrics an experiment must not harm (latency, refunds, support tickets) even if the primary metric improves. A guardrail breach can block a winning variant."],
  ["Statistical Power", "Probability of detecting a true effect of a given size (typically 80%). Underpowered tests produce noisy, non-significant results — hence 'Needs More Sample Size'."],
  ["Net Revenue Retention", "Revenue from an existing customer base after expansion, contraction and churn, divided by starting revenue. Above 100% means the base grows on its own."],
  ["p-value & Z-score", "Two-proportion z-test. Z = (p₂ − p₁) / pooled SE. p < 0.05 means the observed difference would be unlikely under no true effect."],
];
function Glossary({ open, onOpenChange }: { open: boolean; onOpenChange: (b: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>Methodology & Metrics Glossary</DialogTitle><DialogDescription>How every number on this dashboard is defined.</DialogDescription></DialogHeader>
        <dl className="space-y-4">{TERMS.map(([t, d]) => <div key={t}><dt className="text-sm font-semibold">{t}</dt><dd className="mt-1 text-sm text-muted-foreground">{d}</dd></div>)}</dl>
      </DialogContent>
    </Dialog>
  );
}
