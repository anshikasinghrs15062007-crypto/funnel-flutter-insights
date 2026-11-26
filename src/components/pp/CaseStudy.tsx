import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { usePulse } from "./context";
import { funnel, cohorts } from "@/lib/data";
import { abTest } from "@/lib/stats";
import { cn } from "@/lib/utils";

export function CaseStudy() {
  const { caseOpen, setCaseOpen, filters } = usePulse();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const f = funnel(filters);
  const onbDrop = f[2]!;
  const cs = cohorts(filters);
  const w4 = cs.slice(0, 5).map((c) => c.weeks[4] ?? 0);
  const ab = abTest(18400, 1269, 18350, 1426);
  const steps = [
    { tag: "Problem Statement", to: "/" as const, body: <>
      <p>Trial-to-paid conversion has flattened while signups keep growing. Leadership asks: <b>where are activated-looking users leaking, and what single change would move revenue?</b></p>
      <p>Scope: last-30-day trial users, all platforms. Success metric: trial-to-paid conversion. Guardrails: support tickets, time-to-value.</p></> },
    { tag: "Hypothesis", to: "/" as const, body: <>
      <p>The Overview insights show users who finish onboarding step 3 within 24h retain ~2.4× better. <b>Hypothesis:</b> friction in the data-source connection step delays time-to-value, suppressing both retention and conversion.</p>
      <p>If we remove that friction, more users reach the core action on day 1 → higher D30 retention → higher paid conversion.</p></> },
    { tag: "Funnel Findings", to: "/funnel" as const, body: <>
      <p>Account Created → Onboarding Completed converts at only <b>{onbDrop.stepConv.toFixed(1)}%</b>, losing <b>{onbDrop.dropOff.toLocaleString()}</b> users this period — the largest absolute leak after the landing page.</p>
      <p>Drop-off reasons: <b>44%</b> abandon at data source connection. Paid Social users leak harder than Organic Search at every stage.</p></> },
    { tag: "Cohort Findings", to: "/retention" as const, body: <>
      <p>Week-4 retention across the first five cohorts: <b>{w4.map((v) => `${v.toFixed(0)}%`).join(" → ")}</b>. Later cohorts — which received the onboarding checklist — curve flatter after week 2.</p>
      <p>The retention curve stabilises around week 5, suggesting a habit forms once users hit the core action repeatedly.</p></> },
    { tag: "A/B Test Result", to: "/experiments" as const, body: <>
      <p>"One-Click SSO Onboarding" auto-connected the warehouse during signup. Control {ab.crControl.toFixed(2)}% vs Variant {ab.crVariant.toFixed(2)}% trial-to-paid.</p>
      <p>Lift <b>+{ab.lift.toFixed(1)}%</b>, z = {ab.z.toFixed(2)}, p = {ab.pValue < 0.001 ? "<0.001" : ab.pValue.toFixed(3)}, 95% CI [{ab.ciLow.toFixed(2)}, {ab.ciHigh.toFixed(2)}] pp. Guardrail: support tickets −3.1%. Verdict: <b>{ab.verdict}</b>.</p></> },
    { tag: "Recommendation", to: "/experiments" as const, body: <>
      <p><b>Ship One-Click SSO Onboarding to 100%</b> and make guided data-source connection the default path.</p>
      <ul className="list-disc space-y-1 pl-5"><li>Expected impact: ~+{(ab.lift * 0.8).toFixed(0)}% trial-to-paid (discounted for novelty effect).</li><li>Next test: AI Template Suggestions to shorten time-to-first-dashboard.</li><li>Monitor: D30 retention of the post-launch cohort and refund-rate guardrail.</li></ul></> },
  ];
  const s = steps[step]!;
  return (
    <Sheet open={caseOpen} onOpenChange={setCaseOpen}>
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Product Analyst Case Study</SheetTitle>
          <SheetDescription>"Why isn't signup growth turning into revenue?" — live numbers from the current filters.</SheetDescription>
        </SheetHeader>
        <div className="flex gap-1 px-4">{steps.map((x, i) => <button key={x.tag} aria-label={x.tag} onClick={() => setStep(i)} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />)}</div>
        <div className="flex-1 overflow-y-auto px-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Step {step + 1} of {steps.length}</p>
          <h3 className="mt-1 text-lg font-bold">{s.tag}</h3>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground [&_b]:text-foreground">{s.body}</div>
          <Button variant="link" className="mt-2 px-0" onClick={() => nav({ to: s.to })}>View evidence in dashboard →</Button>
        </div>
        <div className="flex justify-between border-t border-border p-4">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" /> Back</Button>
          {step < steps.length - 1
            ? <Button onClick={() => { setStep(step + 1); nav({ to: steps[step + 1]!.to }); }}>Next <ArrowRight className="h-4 w-4" /></Button>
            : <Button onClick={() => { setCaseOpen(false); setStep(0); }}>Finish</Button>}
        </div>
      </SheetContent>
    </Sheet>
  );
}
