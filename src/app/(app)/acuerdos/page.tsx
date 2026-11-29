"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, FileSignature, Handshake, MessageSquare, Send, ShieldCheck, XCircle } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { AccessGate } from "@/components/shared/access-gate";
import { PageHeader, Pill, SimulatedTag, SourceChip } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { AGREEMENTS, type AgreementEvent } from "@/lib/data/finance";
import { useStore } from "@/lib/store";
import { cn, fmtDate } from "@/lib/utils";

const KIND: Record<AgreementEvent["kind"], { label: string; icon: typeof Handshake; tone: string }> = {
  acuerdo: { label: "Acuerdo formal", icon: FileSignature, tone: "bg-moss text-canvas" },
  propuesta: { label: "Propuesta", icon: Send, tone: "bg-moss-wash text-moss" },
  conversacion: { label: "Conversación", icon: MessageSquare, tone: "bg-line text-ink-soft" },
  sin_aprobacion: { label: "Sin aprobación", icon: CircleAlert, tone: "bg-gold-wash text-gold" },
  promesa: { label: "Promesa", icon: Handshake, tone: "bg-signal-wash text-signal" },
  incumplimiento: { label: "Hecho / vencimiento", icon: XCircle, tone: "bg-danger-wash text-danger" },
};

const STATUS = {
  vigente: { t: "Vigente", tone: "moss" as const },
  no_formalizado: { t: "No formalizado", tone: "gold" as const },
  incumplido: { t: "Incumplido", tone: "danger" as const },
  abierto: { t: "Abierto", tone: "neutral" as const },
};

export default function AcuerdosPage() {
  return (
    <AccessGate module="acuerdos">
      <Acuerdos />
    </AccessGate>
  );
}

function Acuerdos() {
  const { propose } = useStore();
  const [id, setId] = useState(AGREEMENTS[0].id);
  const [sent, setSent] = useState<Record<string, boolean>>({});
  const a = AGREEMENTS.find((x) => x.id === id)!;

  return (
    <div>
      <PageHeader
        eyebrow="Caso 9 · Investigador de acuerdos y promesas"
        title="Acuerdos y promesas"
        description="¿Qué se prometió, quién lo dijo y si alguien lo aprobó? Reishi separa propuestas, conversaciones y acuerdos formales."
        actions={<SimulatedTag />}
      />
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        {Object.entries(KIND).map(([k, v]) => (
          <span key={k} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1", v.tone)}><v.icon className="size-3" />{v.label}</span>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <ul className="space-y-2">
          {AGREEMENTS.map((x) => (
            <li key={x.id}>
              <button onClick={() => setId(x.id)} className={cn("card w-full p-4 text-left transition-colors", id === x.id ? "border-moss-deep bg-moss-wash/30" : "card-hover")}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-ink">{x.client}</span>
                  <Pill tone={STATUS[x.status].tone}>{STATUS[x.status].t}</Pill>
                </div>
                <div className="mt-1 text-xs text-ink-faint">{x.topic}</div>
                <div className="mt-2 font-mono text-[10px] text-ink-faint">{x.events.length} eventos · {x.events.length} fuentes</div>
              </button>
            </li>
          ))}
        </ul>

        <AnimatePresence mode="wait">
          <motion.div key={a.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="card p-5 md:p-6">
            <div className="eyebrow">{a.client}</div>
            <h2 className="mt-1 text-xl font-semibold text-ink">{a.topic}</h2>

            <ol className="relative mt-6 ml-3 border-l border-line-strong">
              {a.events.map((e, i) => {
                const K = KIND[e.kind];
                return (
                  <motion.li key={e.date + e.kind} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.12 }} className="relative pb-6 pl-8 last:pb-0">
                    <span className={cn("absolute -left-[14px] top-0 grid size-7 place-items-center rounded-full ring-4 ring-surface", K.tone)}><K.icon className="size-3.5" /></span>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-ink">{fmtDate(e.date)}</span>
                      <span className="text-xs text-ink-faint">· {K.label}</span>
                    </div>
                    <div className="mt-1 text-sm text-ink">{e.text}</div>
                    <div className="mt-1 text-xs text-ink-faint">{e.who}</div>
                    <div className="mt-2"><SourceChip id={e.sourceId} compact /></div>
                  </motion.li>
                );
              })}
            </ol>

            <div className="mt-6 rounded-2xl border border-moss-deep/40 bg-moss-wash/30 p-4">
              <div className="flex items-start gap-3">
                <AgentAvatar agent="reishi" size={34} />
                <div>
                  <div className="eyebrow">Conclusión de Reishi</div>
                  <p className="mt-1 text-sm text-ink">{a.conclusion}</p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                disabled={sent[a.id]}
                onClick={() => {
                  propose({ title: `Respuesta a ${a.client}: ${a.topic.toLowerCase()}`, kind: "correo", agent: "Reishi", responsible: "Sofía Lozano", summary: a.conclusion, sourceIds: a.events.map((e) => e.sourceId), module: "acuerdos" });
                  setSent((s) => ({ ...s, [a.id]: true }));
                }}
              >
                {sent[a.id] ? "Borrador en la bandeja" : "Preparar respuesta al cliente"}
              </Button>
              <span className="flex items-center gap-1.5 text-xs text-ink-faint"><ShieldCheck className="size-3.5 text-moss" /> Ningún mensaje sale del prototipo.</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
