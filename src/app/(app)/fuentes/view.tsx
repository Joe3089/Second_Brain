"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeftRight, Lock, Search } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { AccessGate } from "@/components/shared/access-gate";
import { PageHeader, Pill, SOURCE_ICON, SimulatedTag, SourceChip, VerificationBadge } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CONTRADICTIONS } from "@/lib/data/finance";
import { SOURCES, SOURCE_TYPE_LABEL, sourceById } from "@/lib/data/sources";
import { useStore } from "@/lib/store";
import type { SourceType, Verification } from "@/lib/types";
import { cn, fmtDate } from "@/lib/utils";

const VERSION_FIELDS = [
  { field: "Producto", a: "Café de origen Huila 1 kg", b: "Café de origen Huila 1 kg" },
  { field: "Precio por kilo", a: "$12.50", b: "$14.00" },
  { field: "Vigencia", a: "Desde 15 oct 2026", b: "Desde 1 sep 2026" },
  { field: "Plazo de pago", a: "30 días", b: "Según contrato" },
  { field: "Responsable", a: "Sofía Lozano", b: "Martín Salazar" },
  { field: "Aprobado por", a: "(vacío)", b: "Comité financiero" },
];

export default function FuentesPage() {
  return (
    <AccessGate module="fuentes">
      <Fuentes />
    </AccessGate>
  );
}

function Fuentes() {
  const { openSource, can, propose } = useStore();
  const [q, setQ] = useState("");
  const [type, setType] = useState<SourceType | "todos">("todos");
  const [verif, setVerif] = useState<Verification | "todas">("todas");
  const [sent, setSent] = useState<Record<string, boolean>>({});
  const pricesLocked = can("precios_negociados") === "none";

  const rows = useMemo(
    () => SOURCES.filter((s) => (type === "todos" || s.type === type) && (verif === "todas" || s.verification === verif) && (!q || (s.name + s.supports + s.owner).toLowerCase().includes(q.toLowerCase()))),
    [q, type, verif],
  );

  return (
    <div>
      <PageHeader
        eyebrow="Caso 7 · Detector de contradicciones y versiones"
        title="Fuentes y documentos"
        description="Todo lo que Reishi cita viene de aquí. Abre un documento, compara versiones y revisa qué no cuadra."
        actions={<SimulatedTag />}
      />
      <Tabs defaultValue="contradicciones">
        <TabsList className="mb-4">
          <TabsTrigger value="contradicciones">Contradicciones ({CONTRADICTIONS.length})</TabsTrigger>
          <TabsTrigger value="comparar">Comparar versiones</TabsTrigger>
          <TabsTrigger value="todas">Todas las fuentes ({SOURCES.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="contradicciones">
          <div className="grid gap-3 lg:grid-cols-2">
            {CONTRADICTIONS.map((c, i) => {
              const locked = [c.a.sourceId, c.b.sourceId].some((id) => {
                const s = sourceById(id);
                return s?.restricted && can(s.restricted) === "none";
              });
              return (
                <motion.div key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className="card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium text-ink">{c.title}</div>
                    <Pill tone={c.severity === "alta" ? "danger" : "gold"}>Severidad {c.severity}</Pill>
                  </div>
                  <div className="mt-1 text-xs text-ink-faint">{c.field}</div>
                  {locked ? (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-line p-3 text-sm text-ink-faint"><Lock className="size-4 text-gold" /> Valores ocultos por Amanita para tu rol.</div>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 items-stretch gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                      <div className="min-w-0 rounded-xl border border-danger/25 bg-danger-wash/30 p-3">
                        <div className="num break-words font-heading text-lg font-semibold leading-snug text-danger xl:text-xl">{c.a.value}</div>
                        <div className="mt-2"><SourceChip id={c.a.sourceId} compact /></div>
                      </div>
                      <div className="grid place-items-center"><ArrowLeftRight className="size-4 rotate-90 text-ink-faint sm:rotate-0" /></div>
                      <div className="min-w-0 rounded-xl border border-moss-deep/40 bg-moss-wash/30 p-3">
                        <div className="num break-words font-heading text-lg font-semibold leading-snug text-moss xl:text-xl">{c.b.value}</div>
                        <div className="mt-2"><SourceChip id={c.b.sourceId} compact /></div>
                      </div>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                    <Pill tone="danger">{c.gap}</Pill>
                    <span className="text-ink-soft">{c.missing}</span>
                  </div>
                  <Button
                    size="sm"
                    variant={sent[c.id] ? "outline" : "secondary"}
                    disabled={sent[c.id]}
                    className="mt-4"
                    onClick={() => {
                      propose({ title: `Resolver: ${c.title}`, kind: "ajuste", agent: "Reishi", responsible: "Martín Salazar", summary: `${c.gap}. ${c.missing}`, sourceIds: [c.a.sourceId, c.b.sourceId], module: "fuentes" });
                      setSent((s) => ({ ...s, [c.id]: true }));
                    }}
                  >
                    {sent[c.id] ? "En la bandeja" : "Pedir aprobación formal"}
                  </Button>
                </motion.div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="comparar">
          {pricesLocked ? (
            <div className="card flex items-center gap-3 p-6 text-sm text-ink-soft"><AgentAvatar agent="amanita" size={36} /> Amanita oculta listas de precios y propuestas para tu rol.</div>
          ) : (
            <div className="card overflow-hidden">
              <div className="grid grid-cols-[140px_1fr_1fr] border-b border-line text-sm md:grid-cols-[200px_1fr_1fr]">
                <div className="p-3 text-xs text-ink-faint">Campo</div>
                <button onClick={() => openSource("SRC-PROP-ALTURA-V3")} className="border-l border-line p-3 text-left font-medium text-ink hover:bg-line/30">Propuesta Café Altura v3<div className="text-xs font-normal text-ink-faint">15 oct 2026 · Drive</div></button>
                <button onClick={() => openSource("SRC-LISTA-V7")} className="border-l border-line p-3 text-left font-medium text-ink hover:bg-line/30">Lista de precios 2026 v7<div className="text-xs font-normal text-ink-faint">1 sep 2026 · Hojas</div></button>
              </div>
              {VERSION_FIELDS.map((f, i) => {
                const diff = f.a !== f.b;
                return (
                  <motion.div key={f.field} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.06 }} className={cn("grid grid-cols-[140px_1fr_1fr] border-b border-line/60 text-sm last:border-0 md:grid-cols-[200px_1fr_1fr]", diff && "bg-gold-wash/15")}>
                    <div className="p-3 text-ink-soft">{f.field}</div>
                    <div className={cn("border-l border-line p-3", diff ? "text-danger" : "text-ink")}>{f.a}</div>
                    <div className={cn("border-l border-line p-3", diff ? "text-moss" : "text-ink")}>{f.b}</div>
                  </motion.div>
                );
              })}
              <div className="flex gap-3 border-t border-line bg-canvas/50 p-4">
                <AgentAvatar agent="reishi" size={32} />
                <p className="text-sm text-ink-soft">
                  La propuesta aplica <b className="text-ink">$12.50</b> frente a <b className="text-ink">$14.00</b> de la lista vigente: una diferencia del <b className="text-ink">12 %</b>.
                  No identifiqué una aprobación formal: el campo «Aprobado por» está vacío y el acta del 28 oct no la menciona. El contrato marco exige aprobación escrita (cláusula 6.2).
                </p>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="todas">
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-line p-3 md:flex-row">
              <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-line bg-canvas px-3">
                <Search className="size-4 text-ink-faint" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar documento, dato o responsable" aria-label="Buscar fuentes" className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint" />
              </div>
              <select value={type} onChange={(e) => setType(e.target.value as typeof type)} aria-label="Tipo" className="h-9 rounded-lg border border-line bg-canvas px-2 text-sm text-ink-soft">
                <option value="todos">Todos los tipos</option>
                {Object.entries(SOURCE_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select value={verif} onChange={(e) => setVerif(e.target.value as typeof verif)} aria-label="Verificación" className="h-9 rounded-lg border border-line bg-canvas px-2 text-sm text-ink-soft">
                <option value="todas">Toda verificación</option>
                <option value="verificado">Verificado</option>
                <option value="parcial">Parcial</option>
                <option value="inconsistente">Inconsistente</option>
                <option value="sin_aprobacion">Sin aprobación</option>
              </select>
            </div>
            <ul>
              {rows.map((s) => {
                const Icon = SOURCE_ICON[s.type];
                const locked = s.restricted && can(s.restricted) === "none";
                return (
                  <li key={s.id}>
                    <button onClick={() => openSource(s.id)} className="flex w-full items-center gap-3 border-b border-line/60 px-4 py-3 text-left transition-colors hover:bg-line/30">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-line">{locked ? <Lock className="size-4 text-gold" /> : <Icon className="size-4 text-moss" />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{locked ? "Fuente restringida" : s.name}</span>
                        <span className="block truncate text-xs text-ink-faint">{s.origin} · {fmtDate(s.date)} · {s.owner}{!locked && ` · ${s.supports}`}</span>
                      </span>
                      <span className="hidden sm:block"><VerificationBadge v={s.verification} /></span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {rows.length === 0 && <div className="p-8 text-center text-sm text-ink-faint">Sin resultados.</div>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
