"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { CalendarDays, Check, Clock, FileText, Loader2, Lock, Sparkles, Users } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { AccessGate } from "@/components/shared/access-gate";
import { PageHeader, Pill, SOURCE_ICON, SimulatedTag, SourceChip, Sources, VerificationBadge } from "@/components/shared/kit";
import { sourceById } from "@/lib/data/sources";
import type { SourceType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CASH_THRESHOLD, COMMITTEE, WEEK_CLOSE, overdueTotal, pendingPaymentsTotal, projectCash } from "@/lib/data/finance";
import { useStore } from "@/lib/store";
import { cn, fmtDate, usd } from "@/lib/utils";

const STEPS = ["Leyendo acta anterior", "Consolidando cartera y caja", "Revisando desviaciones", "Redactando informe"];

export default function ComitesPage() {
  return (
    <AccessGate module="comites">
      <Comites />
    </AccessGate>
  );
}

function Comites() {
  const { propose } = useStore();
  const [included, setIncluded] = useState<Record<string, boolean>>(Object.fromEntries(COMMITTEE.agenda.map((a) => [a.id, true])));
  const [step, setStep] = useState(-1);
  const [sent, setSent] = useState(false);
  const [tab, setTab] = useState("agenda");
  const allDocs = Array.from(new Set(COMMITTEE.agenda.flatMap((a) => a.sourceIds)));
  const totalMin = COMMITTEE.agenda.filter((a) => included[a.id]).reduce((s, a) => s + a.minutes, 0);
  const s51 = projectCash("base")[2];

  const generate = () => {
    setStep(0);
    setTab("informe");
    STEPS.forEach((_, i) => setTimeout(() => setStep(i + 1), 650 * (i + 1)));
  };

  // Texto completo del informe: se adjunta a la propuesta para revisarlo en la Bandeja
  const reportBody = [
    `Informe para el comité del ${fmtDate(COMMITTEE.date)}`,
    "",
    "1. Cartera",
    `Cartera vencida de ${usd(overdueTotal)} (+21 % vs semana 47). Casa Verde incumplió su promesa del 25 nov. Café Altura opera con 45 días no aprobados.`,
    "",
    "2. Caja",
    `Ingresos ${usd(WEEK_CLOSE.current.inflow)} y egresos ${usd(WEEK_CLOSE.current.outflow)} esta semana. En ${s51.week} el saldo proyectado es ${usd(s51.balance)}, bajo el umbral de ${usd(CASH_THRESHOLD)}.`,
    "",
    "3. Presupuesto y proveedores",
    `Transporte +18.9 % y empaques +20 %. Pagos pendientes por ${usd(pendingPaymentsTotal)}, uno posiblemente duplicado.`,
    "",
    "4. Decisiones que se piden",
    ...COMMITTEE.agenda.filter((a) => a.decision && included[a.id]).map((a) => `• ${a.title}`),
  ].join("\n");

  return (
    <div>
      <PageHeader
        eyebrow="Caso 5 · Preparador de comités financieros"
        title={COMMITTEE.title}
        description="Reishi arma la agenda con evidencia, recuerda lo que se decidió y lo que quedó pendiente, y prepara el informe."
        actions={<SimulatedTag />}
      />
      <div className="card mb-4 flex flex-col gap-4 p-4 md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-xl bg-moss-wash text-moss"><CalendarDays className="size-5" /></span>
          <div>
            <div className="font-medium text-ink">Lunes {fmtDate(COMMITTEE.date)} · {COMMITTEE.time}</div>
            <div className="text-xs text-ink-faint">Sala de juntas y videollamada</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-ink-soft md:ml-6"><Users className="size-4 text-ink-faint" />{COMMITTEE.attendees.join(", ")}</div>
        <div className="flex items-center gap-2 md:ml-auto">
          <SourceChip id={COMMITTEE.calendarSource} />
          <Button onClick={generate} disabled={step >= 0 && step < STEPS.length}><Sparkles /> Preparar informe</Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList className="mb-4">
          <TabsTrigger value="agenda">Agenda</TabsTrigger>
          <TabsTrigger value="documentos">Documentos ({allDocs.length})</TabsTrigger>
          <TabsTrigger value="decisiones">Decisiones anteriores</TabsTrigger>
          <TabsTrigger value="informe">Informe</TabsTrigger>
        </TabsList>

        <TabsContent value="agenda">
          <div className="card divide-y divide-line">
            {COMMITTEE.agenda.map((a, i) => (
              <motion.div key={a.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className={cn("flex flex-col gap-3 p-4 md:flex-row md:items-start", !included[a.id] && "opacity-50")}>
                <button
                  onClick={() => setIncluded((s) => ({ ...s, [a.id]: !s[a.id] }))}
                  aria-pressed={included[a.id]}
                  aria-label={`Incluir ${a.title}`}
                  className={cn("grid size-6 shrink-0 place-items-center rounded-md border transition-colors", included[a.id] ? "border-moss bg-moss text-canvas" : "border-line-strong")}
                >
                  {included[a.id] && <Check className="size-4" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-ink-faint">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-medium text-ink">{a.title}</span>
                    {a.decision && <Pill tone="gold">Requiere decisión</Pill>}
                  </div>
                  <div className="mt-1 text-xs text-ink-faint">{a.owner} · {a.minutes} min</div>
                  <Sources ids={a.sourceIds} className="mt-2" />
                </div>
              </motion.div>
            ))}
            <div className="flex items-center justify-between p-4 text-sm">
              <span className="flex items-center gap-2 text-ink-soft"><Clock className="size-4" /> Duración estimada</span>
              <b className="num text-ink">{totalMin} min</b>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="documentos">
          <CommitteeDocs ids={[...allDocs, "SRC-ACTA-COMITE-1124"]} agenda={COMMITTEE.agenda} />
        </TabsContent>

        <TabsContent value="decisiones">
          <div className="card divide-y divide-line">
            {COMMITTEE.previousDecisions.map((d) => (
              <div key={d.text} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <div className="text-sm text-ink">{d.text}</div>
                  <div className="mt-1"><SourceChip id={d.sourceId} compact /></div>
                </div>
                <Pill tone={d.status === "cumplida" ? "moss" : d.status === "en curso" ? "gold" : "danger"}>{d.status}</Pill>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="informe">
          {step < 0 ? (
            <div className="card grid place-items-center p-10 text-center">
              <FileText className="size-8 text-ink-faint" />
              <p className="mt-2 text-sm text-ink-soft">Aún no hay informe. Pulsa «Preparar informe» y Reishi lo redacta con las fuentes de la agenda.</p>
            </div>
          ) : step < STEPS.length ? (
            <div className="card p-6">
              <div className="flex items-center gap-3"><AgentAvatar agent="reishi" size={36} state="thinking" /><span className="text-sm text-signal">Preparando el informe del comité</span></div>
              <ul className="mt-4 space-y-2">
                {STEPS.map((s, i) => (
                  <li key={s} className={cn("flex items-center gap-2 text-sm", i < step ? "text-ink-soft" : i === step ? "text-ink" : "text-ink-faint/60")}>
                    {i < step ? <Check className="size-4 text-moss" /> : i === step ? <Loader2 className="size-4 animate-spin text-signal" /> : <span className="size-4 rounded-full border border-line-strong" />}
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <motion.article initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="eyebrow">Borrador · preparado por Reishi</div>
                <Pill tone="gold">Pendiente de aprobación</Pill>
              </div>
              <h2 className="mt-2 text-xl font-semibold text-ink">Informe para el comité del {fmtDate(COMMITTEE.date)}</h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <section>
                  <h3 className="text-sm font-semibold text-ink">1. Cartera</h3>
                  <p className="mt-1 text-sm text-ink-soft">Cartera vencida de {usd(overdueTotal)} (+21 % vs semana 47). Casa Verde incumplió su promesa del 25 nov. Café Altura opera con 45 días no aprobados.</p>
                  <Sources ids={["SRC-FAC-1042", "SRC-ACTA-1028"]} className="mt-2" />
                </section>
                <section>
                  <h3 className="text-sm font-semibold text-ink">2. Caja</h3>
                  <p className="mt-1 text-sm text-ink-soft">Ingresos {usd(WEEK_CLOSE.current.inflow)} y egresos {usd(WEEK_CLOSE.current.outflow)} esta semana. En {s51.week} el saldo proyectado es {usd(s51.balance)}, bajo el umbral de {usd(CASH_THRESHOLD)}.</p>
                  <Sources ids={["SRC-FLUJO", "SRC-NOMINA"]} className="mt-2" />
                </section>
                <section>
                  <h3 className="text-sm font-semibold text-ink">3. Presupuesto y proveedores</h3>
                  <p className="mt-1 text-sm text-ink-soft">Transporte +18.9 % y empaques +20 %. Pagos pendientes por {usd(pendingPaymentsTotal)}, uno posiblemente duplicado.</p>
                  <Sources ids={["SRC-TARIFA-RN", "SRC-TARIFA-SIERRA"]} className="mt-2" />
                </section>
                <section>
                  <h3 className="text-sm font-semibold text-ink">4. Decisiones que se piden</h3>
                  <ul className="mt-1 list-inside list-disc space-y-0.5 text-sm text-ink-soft">
                    {COMMITTEE.agenda.filter((a) => a.decision && included[a.id]).map((a) => <li key={a.id}>{a.title}</li>)}
                  </ul>
                </section>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
                <Button
                  disabled={sent}
                  onClick={() => {
                    propose({ title: `Informe del comité financiero ${fmtDate(COMMITTEE.date)}`, kind: "informe", agent: "Reishi", responsible: "Martín Salazar", summary: "Informe con cartera, caja, presupuestos y decisiones solicitadas. Se comparte solo tras aprobación.", body: reportBody, sourceIds: allDocs.slice(0, 5), module: "comites" });
                    setSent(true);
                  }}
                >
                  {sent ? "En la bandeja" : "Enviar a aprobación"}
                </Button>
                <Button variant="outline" onClick={generate}>Regenerar</Button>
              </div>
            </motion.article>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

const DOC_GROUPS: { label: string; types: SourceType[] }[] = [
  { label: "Facturas y extractos", types: ["factura", "extracto"] },
  { label: "Hojas de cálculo", types: ["hoja"] },
  { label: "Contratos y órdenes", types: ["contrato", "orden"] },
  { label: "Correos y mensajes", types: ["correo", "whatsapp"] },
  { label: "Actas y reuniones", types: ["acta", "reunion"] },
];

/** Documentos del comité agrupados por tipo, con fecha, responsable, estado y punto de agenda que respaldan */
function CommitteeDocs({ ids, agenda }: { ids: string[]; agenda: { id: string; title: string; sourceIds: string[] }[] }) {
  const { openSource, can } = useStore();
  const docs = [...new Set(ids)].map((id) => sourceById(id)).filter((d): d is NonNullable<typeof d> => !!d);
  const pointOf = (id: string) => agenda.findIndex((a) => a.sourceIds.includes(id));
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">Documentos que Reishi adjunta al comité, agrupados por tipo. Abre cualquiera para ver el dato que respalda.</p>
      {DOC_GROUPS.map((g) => {
        const list = docs.filter((d) => g.types.includes(d.type)).sort((a, b) => b.date.localeCompare(a.date));
        if (!list.length) return null;
        return (
          <div key={g.label} className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="text-sm font-semibold text-ink">{g.label}</span>
              <span className="num font-mono text-[10px] text-ink-faint">{list.length}</span>
            </div>
            <ul className="divide-y divide-line">
              {list.map((d) => {
                const Icon = SOURCE_ICON[d.type];
                const locked = d.restricted && can(d.restricted) === "none";
                const p = pointOf(d.id);
                return (
                  <li key={d.id}>
                    <button onClick={() => openSource(d.id)} className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-line/40">
                      {locked ? <Lock className="size-4 text-gold" /> : <Icon className="size-4 text-moss" />}
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-ink">{locked ? "Fuente restringida" : d.name}</span>
                        <span className="block text-[11px] text-ink-faint">
                          {fmtDate(d.date)} · {d.owner} · {d.origin}{p >= 0 ? ` · Punto ${p + 1} de la agenda` : ""}
                        </span>
                      </span>
                      {!locked && <VerificationBadge v={d.verification} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
