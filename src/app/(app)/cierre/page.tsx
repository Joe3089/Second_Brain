"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Check, ClipboardList, FileText, Loader2, Sparkles } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { C } from "@/components/charts/charts";
import { AccessGate } from "@/components/shared/access-gate";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { PageHeader, Pill, SectionTitle, SimulatedTag, Sources } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { WEEK_CLOSE } from "@/lib/data/finance";
import { useStore } from "@/lib/store";
import { cn, usd } from "@/lib/utils";

const ROWS = [
  { key: "inflow", label: "Ingresos", goodUp: true, sourceId: "SRC-FLUJO" },
  { key: "outflow", label: "Egresos", goodUp: false, sourceId: "SRC-FLUJO" },
  { key: "overdue", label: "Cartera vencida", goodUp: false, sourceId: "SRC-FAC-1042" },
  { key: "pendingPayments", label: "Pagos pendientes", goodUp: false, sourceId: "SRC-OC-778" },
] as const;

const CONSOLIDATE = ["Ingresos del sistema contable", "Egresos y pagos", "Cartera por cliente", "Pagos pendientes y soportes", "Desviaciones de presupuesto"];

const PENDING = [
  { t: "Cobrar FAC-1042 a Hotel Casa Verde", owner: "Andrea Mora" },
  { t: "Resolver posible duplicado T-554-B", owner: "Martín Salazar" },
  { t: "Firmar acta de recepción OC-781", owner: "Diego Ramírez" },
  { t: "Responder a Café Altura sobre plazo", owner: "Sofía Lozano" },
];

export default function CierrePage() {
  return (
    <AccessGate module="cierre">
      <Cierre />
    </AccessGate>
  );
}

function Cierre() {
  const { propose } = useStore();
  const reduce = useReducedMotion();
  const [done, setDone] = useState(reduce ? CONSOLIDATE.length : 0);
  const [report, setReport] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [sent, setSent] = useState(false);
  const cur = WEEK_CLOSE.current;
  const prev = WEEK_CLOSE.previous;

  useEffect(() => {
    if (done >= CONSOLIDATE.length) return;
    const t = setTimeout(() => setDone((d) => d + 1), 450);
    return () => clearTimeout(t);
  }, [done]);

  const ready = done >= CONSOLIDATE.length;
  const net = cur.inflow - cur.outflow;

  const write = () => {
    setWriting(true);
    setTimeout(() => {
      setReport(
        `Cierre semana 48 (24-28 nov 2026)\n\n` +
          `Ingresos ${usd(cur.inflow)} (+9.5 % vs semana 47) y egresos ${usd(cur.outflow)} (-6.0 %). Flujo neto positivo de ${usd(net)}.\n\n` +
          `Cartera vencida sube a ${usd(cur.overdue)} (+21.2 %), concentrada en Hotel Casa Verde ($2,400, promesa incumplida) y Café Altura ($1,850, plazo en disputa).\n\n` +
          `Pagos pendientes por ${usd(cur.pendingPayments)}: uno listo (Tostadora Los Andes), uno sin acta de recepción, uno posiblemente duplicado y uno con tarifa fuera de contrato.\n\n` +
          `Desviaciones: transporte +18.9 % y empaques +20 %, ambas por cambios de tarifa sin aprobación de Finanzas.\n\n` +
          `Alerta: la semana 51 proyecta un saldo de $8,750, bajo el umbral de $10,000.\n\n` +
          `Pendientes: ${PENDING.map((p) => `${p.t} (${p.owner})`).join("; ")}.`,
      );
      setWriting(false);
    }, 1200);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Caso 10 · Copiloto de cierre semanal"
        title="Cierre semanal"
        description="Reishi consolida la semana, la compara con la anterior y redacta el informe. Tú lo revisas y lo apruebas."
        actions={<SimulatedTag />}
      />

      <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
        <div className="card h-fit p-4">
          <SectionTitle aside={ready ? <Pill tone="moss">Listo</Pill> : <Pill tone="signal">En curso</Pill>}>Consolidación</SectionTitle>
          <ul className="space-y-2">
            {CONSOLIDATE.map((s, i) => (
              <li key={s} className={cn("flex items-center gap-2 text-sm", i < done ? "text-ink-soft" : i === done ? "text-ink" : "text-ink-faint/60")}>
                {i < done ? <Check className="size-4 text-moss" /> : i === done ? <Loader2 className="size-4 animate-spin text-signal" /> : <span className="size-4 rounded-full border border-line-strong" />}
                {s}
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-line pt-3">
            <div className="text-xs text-ink-faint">{WEEK_CLOSE.current.label}</div>
            <div className="text-xs text-ink-faint">vs {WEEK_CLOSE.previous.label}</div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {ROWS.map((r, i) => {
              const a = cur[r.key];
              const b = prev[r.key];
              const d = ((a - b) / b) * 100;
              const good = r.goodUp ? d >= 0 : d <= 0;
              return (
                <motion.div key={r.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: ready || i < done ? 1 : 0.3, y: 0 }} className="card p-4">
                  <div className="text-xs text-ink-soft">{r.label}</div>
                  <div className="mt-1 font-heading text-2xl font-semibold text-ink">{ready || i < done ? <AnimatedNumber value={a} /> : "-"}</div>
                  <div className={cn("text-xs", good ? "text-moss" : "text-danger")}>{d >= 0 ? "+" : ""}{d.toFixed(1)} % · antes {usd(b)}</div>
                  <div className="mt-2"><Sources ids={[r.sourceId]} /></div>
                </motion.div>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <div className="card p-4">
              <SectionTitle>Semana 48 frente a semana 47</SectionTitle>
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={ROWS.map((r) => ({ name: r.label, S47: prev[r.key], S48: cur[r.key] }))} margin={{ left: -12, right: 8, top: 8 }}>
                  <CartesianGrid stroke={C.line} vertical={false} />
                  <XAxis dataKey="name" stroke={C.faint} fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke={C.faint} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                  <Tooltip cursor={{ fill: "rgba(168,181,154,0.06)" }} contentStyle={{ background: "#15140F", border: "1px solid #3E3B34", borderRadius: 12, fontSize: 12 }} itemStyle={{ color: "#FBF9F6" }} labelStyle={{ color: "#968F7E" }} formatter={(v) => `$${Number(v).toLocaleString("en-US")}`} />
                  <Legend wrapperStyle={{ fontSize: 11, color: "#B5AD9C" }} />
                  <Bar dataKey="S47" fill="#3E3B34" radius={[4, 4, 0, 0]} isAnimationActive={!reduce} />
                  <Bar dataKey="S48" fill={C.moss} radius={[4, 4, 0, 0]} isAnimationActive={!reduce} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card p-4">
              <SectionTitle aside={<ClipboardList className="size-4 text-ink-faint" />}>Alertas y pendientes</SectionTitle>
              <ul className="space-y-2 text-sm">
                <li className="flex gap-2 text-ink-soft"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" /> Caja bajo umbral en la semana 51</li>
                <li className="flex gap-2 text-ink-soft"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-gold" /> Cartera vencida +21 %</li>
              </ul>
              <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                {PENDING.map((p) => (
                  <li key={p.t} className="flex items-start justify-between gap-2 text-xs"><span className="text-ink">{p.t}</span><span className="shrink-0 text-ink-faint">{p.owner}</span></li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <AgentAvatar agent="reishi" size={34} state={writing ? "thinking" : "ready"} />
                <div>
                  <div className="text-sm font-semibold text-ink">Informe de cierre</div>
                  <div className="text-xs text-ink-faint">Editable antes de aprobar</div>
                </div>
              </div>
              {!report && (
                <Button onClick={write} disabled={!ready || writing}>
                  {writing ? <><Loader2 className="animate-spin" /> Redactando</> : <><Sparkles /> Generar informe</>}
                </Button>
              )}
            </div>
            {report ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Textarea value={report} onChange={(e) => setReport(e.target.value)} rows={14} className="mt-4 border-line bg-canvas text-sm leading-relaxed" aria-label="Informe de cierre" />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    disabled={sent}
                    onClick={() => {
                      propose({ title: "Informe de cierre semana 48", kind: "informe", agent: "Reishi", responsible: "Martín Salazar", summary: "Cierre consolidado con comparación vs semana 47, alertas y pendientes.", body: report, sourceIds: ["SRC-FLUJO", "SRC-FAC-1042", "SRC-OC-778", "SRC-PRESUPUESTO"], module: "cierre" });
                      setSent(true);
                    }}
                  >
                    {sent ? "En la bandeja" : "Enviar a aprobación"}
                  </Button>
                  <Button variant="outline" onClick={write}>Regenerar</Button>
                </div>
              </motion.div>
            ) : (
              <div className="mt-4 grid place-items-center rounded-xl border border-dashed border-line-strong p-8 text-center text-sm text-ink-faint">
                <FileText className="mb-2 size-6" /> {ready ? "Todo consolidado. Genera el informe cuando quieras." : "Esperando la consolidación."}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
