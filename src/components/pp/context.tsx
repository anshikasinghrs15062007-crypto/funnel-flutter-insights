import { createContext, useContext, useState, type ReactNode } from "react";
import type { Filters } from "@/lib/data";

export interface Dataset { name: string; columns: string[]; rows: Record<string, string>[] }
interface Ctx {
  filters: Filters; setFilters: (f: Filters) => void;
  dataset: Dataset | null; setDataset: (d: Dataset | null) => void;
  caseOpen: boolean; setCaseOpen: (b: boolean) => void;
}
const C = createContext<Ctx | null>(null);
export function PulseProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<Filters>({ range: "30d", segment: "all", platform: "all", seed: 1 });
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [caseOpen, setCaseOpen] = useState(false);
  return <C.Provider value={{ filters, setFilters, dataset, setDataset, caseOpen, setCaseOpen }}>{children}</C.Provider>;
}
export function usePulse() { const c = useContext(C); if (!c) throw new Error("PulseProvider missing"); return c; }
