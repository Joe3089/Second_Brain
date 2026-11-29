"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Inbox, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { AgentAvatar, type AgentKey } from "@/components/brand/agent-avatar";
import { AccessGate } from "@/components/shared/access-gate";
import { PageHeader, Pill, SimulatedTag, Sources } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { roleById } from "@/lib/data/roles";
import { useStore } from "@/lib/store";
import type { Approval, ApprovalStatus } from "@/lib/types";
import { cn, fmtTime, usd } from "@/lib/utils";

const TABS: { id: ApprovalStatus; label: string }[] = [
  { id: "pendiente", label: "Esperan tu sí" },
  { id: "cambios", label: "Con cambios" },
  { id: "aprobado", label: "Aprobadas" },
  { id: "rechazado", label: "Descartadas" },
];

const KIND_LABEL: Record<Approval["kind"], string> = {
  correo: "Correo",
  pago: "Pago",
  informe: "Informe",
  condicion_comercial: "Condición comercial",
  acta: "Acta",
  ajuste: "Ajuste",
};

export default function AprobacionesPage() {
  return (
    <AccessGate module="aprobaciones">
      <Suspense>
        <Bandeja />
      </Suspense>
    </AccessGate>
  );
}

function Bandeja() {
  const { approvals, decide, role } = useStore();
  const me = roleById(role).person;
  const [tab, setTab] = useState<ApprovalStatus>("pendiente");
  const [agent, setAgent] = useState("todos");
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const focusId = useSearchParams().get("id");

  // Llegada desde una notificación: abre la propuesta y su pestaña
  useEffect(() => {
    if (!focusId) return;
    const a = approvals.find((x) => x.id === focusId);
    if (!a) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTab(a.status);
    setOpen(a.id);
    requestAnimationFrame(() => document.getElementById(`apr-${a.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  const visible = useMemo(() => approvals.filter((a) => role === "director" || role === "analista" || role === "cobranzas" || a.responsible === me), [approvals, role, me]);
  const list = visible.filter((a) => a.status === tab && (agent === "todos" || a.agent === agent));
  const count = (s: ApprovalStatus) => visible.filter((a) => a.status === s).length;
  const canDecide = (a: Approval) => role === "director" || a.responsible === me;

  return (
    <div>
      <PageHeader
        eyebrow="Nada sale sin tu sí"
        title="Bandeja de aprobaciones"
        description="Los honguitos preparan. Tú apruebas, pides cambios o descartas. Amanita registra cada decisión."
        actions={<SimulatedTag />}
      />
      <div className="mb-4 flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-sm text-ink-soft">
        <Inbox className="mt-0.5 size-4 shrink-0 text-moss" />
        <p>
          <b className="font-medium text-ink">¿Qué es la Bandeja?</b> Es la lista de acciones que Reishi o Amanita prepararon y que no se ejecutan solas: correos, pagos, descuentos, informes y ajustes.
          Cada una espera que una persona con permiso la apruebe, pida cambios o la descarte. En este prototipo, aprobar solo deja registro: nada sale de la aplicación.
        </p>
      </div>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1 rounded-xl border border-line p-1" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("relative rounded-lg px-3 py-1.5 text-sm", tab === t.id ? "text-ink" : "text-ink-faint hover:text-ink")}>
              {tab === t.id && <motion.span layoutId="apr-tab" className="absolute inset-0 rounded-lg bg-moss-wash" />}
              <span className="relative">{t.label} <span className="num ml-1 text-xs text-ink-faint">{count(t.id)}</span></span>
            </button>
          ))}
        </div>
        <select value={agent} onChange={(e) => setAgent(e.target.value)} aria-label="Filtrar por agente" className="h-9 rounded-lg border border-line bg-canvas px-2 text-sm text-ink-soft">
          <option value="todos">Todos los agentes</option>
          <option value="Reishi">Reishi</option>
          <option value="Amanita">Amanita</option>
        </select>
      </div>

      {role !== "director" && role !== "analista" && role !== "cobranzas" && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-gold/30 bg-gold-wash/30 px-4 py-2.5 text-sm text-ink-soft">
          <ShieldCheck className="size-4 text-gold" /> Ves solo las propuestas donde eres responsable.
        </div>
      )}

      <ul className="space-y-3">
        <AnimatePresence initial={false}>
          {list.map((a) => {
            const expanded = open === a.id;
            return (
              <motion.li key={a.id} id={`apr-${a.id}`} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.25 }} className={cn("card overflow-hidden", a.id === focusId && "border-signal/60")}>
                <button onClick={() => { setOpen(expanded ? null : a.id); setNote(""); }} aria-expanded={expanded} className="flex w-full items-start gap-3 p-4 text-left">
                  <AgentAvatar agent={a.agent.toLowerCase() as AgentKey} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-ink">{a.title}</span>
                      <Pill>{KIND_LABEL[a.kind]}</Pill>
                      {a.amount ? <span className="num text-sm text-ink-soft">{usd(a.amount)}</span> : null}
                    </div>
                    <div className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{a.summary}</div>
                    <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-ink-faint">{a.id} · {a.agent} propone · responsable {a.responsible} · {fmtTime(a.createdAt)}</div>
                  </div>
                  <ChevronDown className={cn("mt-1 size-4 text-ink-faint transition-transform", expanded && "rotate-180")} />
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line">
                      <div className="space-y-4 p-4">
                        <p className="text-sm text-ink-soft">{a.summary}</p>
                        {a.body ? (
                          <div>
                            <div className="eyebrow mb-2">{a.kind === "informe" ? "Informe completo" : "Contenido"}</div>
                            <pre className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-canvas p-4 font-sans text-sm leading-relaxed text-ink-soft">{a.body}</pre>
                          </div>
                        ) : a.kind === "informe" ? (
                          <p className="text-xs text-ink-faint">Esta propuesta se creó antes de adjuntar el texto. Vuelve a prepararla desde {a.module === "comites" ? "Comités financieros" : "su módulo"} para verla completa.</p>
                        ) : null}
                        <div>
                          <div className="eyebrow mb-2">Evidencia</div>
                          <Sources ids={a.sourceIds} />
                        </div>
                        {a.status === "pendiente" || a.status === "cambios" ? (
                          canDecide(a) ? (
                            <div className="space-y-2">
                              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota opcional para el registro o para pedir cambios" rows={2} className="border-line bg-canvas text-sm" aria-label="Nota de decisión" />
                              <div className="flex flex-wrap gap-2">
                                <Button onClick={() => { decide(a.id, "aprobado", note); setOpen(null); }}><Check /> Aprobar</Button>
                                <Button variant="outline" onClick={() => { decide(a.id, "cambios", note || "Revisar redacción"); setOpen(null); }}><Pencil /> Solicitar cambios</Button>
                                <Button variant="ghost" onClick={() => { decide(a.id, "rechazado", note); setOpen(null); }}><Trash2 /> Descartar</Button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-ink-faint">Solo {a.responsible} o la dirección financiera pueden decidir sobre esta propuesta.</p>
                          )
                        ) : (
                          <p className="flex items-center gap-2 text-xs text-ink-faint"><ShieldCheck className="size-3.5 text-moss" /> Decisión registrada por Amanita. Acción simulada, sin efecto externo.</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {list.length === 0 && (
        <div className="card grid place-items-center p-10 text-center">
          <Check className="size-6 text-moss" />
          <p className="mt-2 text-sm text-ink-soft">Nada por aquí.</p>
        </div>
      )}
    </div>
  );
}
