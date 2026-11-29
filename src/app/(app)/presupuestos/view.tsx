"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, ArrowRight, ChevronRight, Search, ShieldCheck } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { DeviationBars } from "@/components/charts/charts";
import { AccessGate } from "@/components/shared/access-gate";
import { PageHeader, Pill, SectionTitle, SimulatedTag, SourceChip, Sources } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { BUDGET, CONTRADICTIONS, deviation, type BudgetLine } from "@/lib/data/finance";
import { useStore } from "@/lib/store";
import { cn, usd } from "@/lib/utils";

const KINDS = { todas: "Todas", materia_prima: "Materia prima", operativo: "Operativo", comercial: "Comercial" } as const;

export default function PresupuestosPage() {
  return (
    <AccessGate module="presupuestos">
      <Presupuestos />
    </AccessGate>
  );
}

function Presupuestos() {
  const { can, propose } = useStore();
  const opsOnly = can("presupuesto_total") === "none";
  const [kind, setKind] = useState<keyof typeof KINDS>(opsOnly ? "operativo" : "todas");
  const [q, setQ] = useState("");
  const [minDev, setMinDev] = useState(0);
  const [sel, setSel] = useState<BudgetLine | null>(BUDGET.find((b) => b.category === "Empaques") ?? null);
  const [sent, setSent] = useState<Record<string, boolean>>({});

  const rows = useMemo(
    () =>
      BUDGET.filter((b) => (!opsOnly || b.kind === "operativo") && (kind === "todas" || b.kind === kind) && (!q || b.supplier.toLowerCase().includes(q.toLowerCase()) || b.category.toLowerCase().includes(q.toLowerCase())) && Math.abs(deviation(b)) >= minDev),
    [kind, q, minDev, opsOnly],
  );

  const related = sel ? CONTRADICTIONS.filter((c) => sel.sourceIds.includes(c.a.sourceId) || sel.sourceIds.includes(c.b.sourceId)) : [];

  return (
    <div>
      <PageHeader
        eyebrow="Caso 3 · Auditor de presupuestos, tarifas y proveedores"
        title="Riesgos y presupuestos"
        description="Presupuesto contra gasto real de noviembre, cambios de tarifa y documentos que no cuadran."
        actions={<SimulatedTag />}
      />
      {opsOnly && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-gold/30 bg-gold-wash/30 px-4 py-2.5 text-sm text-ink-soft">
          <ShieldCheck className="size-4 text-gold" /> Vista operativa: Amanita muestra solo transporte, empaques y mantenimiento.
        </div>
      )}

      <div className="card mb-4 flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1 rounded-lg border border-line p-0.5 text-xs">
          {(Object.keys(KINDS) as (keyof typeof KINDS)[]).filter((k) => !opsOnly || k === "operativo").map((k) => (
            <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={cn("rounded-md px-2.5 py-1.5", kind === k ? "bg-moss-wash text-ink" : "text-ink-faint hover:text-ink")}>{KINDS[k]}</button>
          ))}
        </div>
        <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-line bg-canvas px-3">
          <Search className="size-4 text-ink-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar por proveedor o categoría" aria-label="Filtrar proveedor" className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint" />
        </div>
        <div className="flex items-center gap-3 lg:w-72">
          <span className="whitespace-nowrap text-xs text-ink-faint">Desviación ≥ <b className="num text-ink">{minDev} %</b></span>
          <Slider value={[minDev]} min={0} max={20} step={1} onValueChange={(v) => setMinDev(Array.isArray(v) ? v[0] : v)} aria-label="Desviación mínima" />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <div className="card p-4">
            <SectionTitle aside={<span className="text-[11px] text-ink-faint">Línea roja: tolerancia 10 %</span>}>Desviación por categoría</SectionTitle>
            <DeviationBars data={rows.map((b) => ({ category: b.category, deviation: +deviation(b).toFixed(1) }))} />
          </div>
          <div className="card overflow-hidden">
            <ul>
              <AnimatePresence initial={false}>
                {rows.map((b) => {
                  const dv = deviation(b);
                  const pct = Math.min(130, (b.actual / b.budget) * 100);
                  return (
                    <motion.li key={b.category} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <button onClick={() => setSel(b)} className={cn("flex w-full items-center gap-4 border-b border-line/60 p-4 text-left transition-colors hover:bg-line/30", sel?.category === b.category && "bg-moss-wash/30")}>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-ink">{b.category}</span>
                            {b.finding && dv > 10 && <AlertTriangle className="size-3.5 text-danger" />}
                          </div>
                          <div className="text-xs text-ink-faint">{b.supplier}</div>
                          <div className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                            <motion.div className={cn("h-full rounded-full", dv > 10 ? "bg-danger" : dv > 0 ? "bg-gold" : "bg-moss")} initial={{ width: 0 }} animate={{ width: `${(pct / 130) * 100}%` }} transition={{ duration: 0.8 }} />
                            <span className="absolute inset-y-0 w-px bg-ink-faint" style={{ left: `${(100 / 130) * 100}%` }} />
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="num text-sm text-ink">{usd(b.actual)}</div>
                          <div className="num text-xs text-ink-faint">de {usd(b.budget)}</div>
                        </div>
                        <div className={cn("num w-16 text-right text-sm font-semibold", dv > 10 ? "text-danger" : dv > 0 ? "text-gold" : "text-moss")}>{dv > 0 ? "+" : ""}{dv.toFixed(1)} %</div>
                        <ChevronRight className="size-4 text-ink-faint" />
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            {rows.length === 0 && <div className="p-8 text-center text-sm text-ink-faint">Sin líneas con esa desviación.</div>}
          </div>
        </div>

        <div className="card h-fit p-5 xl:sticky xl:top-20">
          {sel ? (
            <AnimatePresence mode="wait">
              <motion.div key={sel.category} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                <div className="eyebrow">{sel.supplier}</div>
                <h2 className="mt-1 text-xl font-semibold text-ink">{sel.category}</h2>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-line p-2"><div className="text-[10px] text-ink-faint">Presupuesto</div><div className="num text-sm font-semibold text-ink">{usd(sel.budget)}</div></div>
                  <div className="rounded-xl border border-line p-2"><div className="text-[10px] text-ink-faint">Real</div><div className="num text-sm font-semibold text-ink">{usd(sel.actual)}</div></div>
                  <div className="rounded-xl border border-line p-2"><div className="text-[10px] text-ink-faint">Diferencia</div><div className={cn("num text-sm font-semibold", sel.actual > sel.budget ? "text-danger" : "text-moss")}>{usd(sel.actual - sel.budget)}</div></div>
                </div>
                <div className="mt-4 flex gap-3 rounded-xl border border-line bg-canvas/50 p-3">
                  <AgentAvatar agent="reishi" size={30} />
                  <p className="text-sm text-ink-soft">{sel.finding ?? "Dentro de lo esperado. No encontré cambios de tarifa ni documentos en conflicto."}</p>
                </div>
                {related.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <div className="eyebrow">Comparación de documentos</div>
                    {related.map((c) => (
                      <div key={c.id} className="rounded-xl border border-line p-3">
                        <div className="text-xs font-medium text-ink">{c.field}</div>
                        <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                          <div className="rounded-lg bg-danger-wash/40 p-2 text-center"><div className="num font-semibold text-danger">{c.a.value}</div><SourceChip id={c.a.sourceId} compact /></div>
                          <ArrowRight className="size-4 text-ink-faint" />
                          <div className="rounded-lg bg-moss-wash/40 p-2 text-center"><div className="num font-semibold text-moss">{c.b.value}</div><SourceChip id={c.b.sourceId} compact /></div>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs"><Pill tone="danger">{c.gap}</Pill><span className="text-ink-faint">{c.missing}</span></div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-4">
                  <div className="eyebrow mb-2">Evidencia</div>
                  <Sources ids={sel.sourceIds} />
                </div>
                {sel.finding && deviation(sel) > 10 && (
                  <Button
                    className="mt-4 w-full"
                    disabled={sent[sel.category]}
                    onClick={() => {
                      propose({ title: `Revisión humana: desviación en ${sel.category}`, kind: "ajuste", agent: "Reishi", responsible: "Martín Salazar", amount: sel.actual - sel.budget, summary: sel.finding!, sourceIds: sel.sourceIds, module: "presupuestos" });
                      setSent((s) => ({ ...s, [sel.category]: true }));
                    }}
                  >
                    {sent[sel.category] ? "En revisión humana" : "Enviar a revisión humana"}
                  </Button>
                )}
              </motion.div>
            </AnimatePresence>
          ) : (
            <p className="text-sm text-ink-faint">Selecciona una categoría para ver el análisis.</p>
          )}
        </div>
      </div>
    </div>
  );
}
