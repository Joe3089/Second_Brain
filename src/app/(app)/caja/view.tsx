"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Banknote, Check, Lightbulb, ShieldCheck, TrendingDown, Wallet } from "lucide-react";
import { CashProjectionChart } from "@/components/charts/charts";
import { AccessGate } from "@/components/shared/access-gate";
import { Item, Stagger } from "@/components/shared/motion";
import { Kpi, PageHeader, Pill, SectionTitle, SimulatedTag, Sources } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { CASH_HISTORY, CASH_NOW, CASH_THRESHOLD, SCENARIOS, projectCash, type Scenario } from "@/lib/data/finance";
import { useStore } from "@/lib/store";
import { cn, usd } from "@/lib/utils";

const ALTERNATIVES = [
  { id: "cobro", title: "Acelerar cobro de cartera vencida", effect: "+$4,250 si Casa Verde y Café Altura pagan en S49", sourceIds: ["SRC-FAC-1042", "SRC-FAC-1047"], module: "cartera" as const },
  { id: "oc790", title: "Mover pago de café verde OC-790 a S52", effect: "Libera $5,600 en S50 sin costo según contrato", sourceIds: ["SRC-OC-778"], module: "pagos" as const },
  { id: "prima", title: "Pagar la prima de diciembre el 22 dic", effect: "Saca $2,900 de S51. Dentro del plazo legal (simulado)", sourceIds: ["SRC-NOMINA"], module: "caja" as const },
];

const ALT_GROUP = "caja-s51";

export default function CajaPage() {
  return (
    <AccessGate module="caja">
      <Caja />
    </AccessGate>
  );
}

function Caja() {
  const { can, propose, approvals, withdraw } = useStore();
  const [scenario, setScenario] = useState<Scenario>("base");
  const [period, setPeriod] = useState<"proyeccion" | "completo">("completo");
  // Las tres alternativas resuelven el mismo problema (S51 bajo el umbral): solo una puede ir a la Bandeja
  const chosen = approvals.find((a) => a.group === ALT_GROUP && a.status !== "rechazado");
  const choose = (a: (typeof ALTERNATIVES)[number]) => {
    if (chosen) withdraw(chosen.id, `se eligió otra alternativa para S51: ${a.title}`);
    propose({ title: a.title, kind: "ajuste", agent: "Reishi", responsible: "Martín Salazar", summary: `${a.effect}. Alternativa elegida entre ${ALTERNATIVES.length} para cubrir S51.`, sourceIds: a.sourceIds, module: a.module, group: ALT_GROUP });
  };
  const summary = can("saldo_caja") !== "full";

  const proj = useMemo(() => projectCash(scenario), [scenario]);
  const chart = useMemo(() => {
    const p = proj.map((w) => ({ label: w.week, inflow: w.inflow, outflow: w.outflow, balance: w.balance }));
    return period === "completo" ? [...CASH_HISTORY.map((h) => ({ label: h.week, inflow: h.inflow, outflow: h.outflow, balance: h.balance })), ...p] : p;
  }, [proj, period]);

  const min = proj.reduce((m, w) => (w.balance < m.balance ? w : m), proj[0]);
  const breach = proj.filter((w) => w.balance < CASH_THRESHOLD);

  return (
    <div>
      <PageHeader
        eyebrow="Caso 2 · Centro de flujo de caja"
        title="Flujo de caja"
        description="Saldo de hoy, compromisos de las próximas cuatro semanas y qué pasa en cada escenario."
        actions={<SimulatedTag />}
      />

      {summary && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-gold/30 bg-gold-wash/30 px-4 py-2.5 text-sm text-ink-soft">
          <ShieldCheck className="size-4 text-gold" /> Vista resumida: Amanita oculta nómina y cuentas bancarias para tu rol.
        </div>
      )}

      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Item><Kpi label="Saldo actual" value={CASH_NOW} icon={Banknote} hint="28 nov" sourceId="SRC-EXTRACTO-NOV" /></Item>
        <Item><Kpi label="Saldo en 4 semanas" value={proj[3].balance} icon={Wallet} hint={SCENARIOS[scenario].label} sourceId="SRC-FLUJO" /></Item>
        <Item><Kpi label="Punto más bajo" value={min.balance} icon={TrendingDown} tone={min.balance < CASH_THRESHOLD ? "danger" : "neutral"} hint={`${min.week} · ${min.label}`} /></Item>
        <Item><Kpi label="Umbral crítico" value={CASH_THRESHOLD} icon={AlertTriangle} tone="gold" hint="Definido en el comité" sourceId="SRC-ACTA-COMITE-1124" /></Item>
      </Stagger>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="card p-4 md:p-5">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex rounded-lg border border-line p-0.5 text-xs" role="tablist" aria-label="Escenario">
              {(Object.keys(SCENARIOS) as Scenario[]).map((s) => (
                <button key={s} role="tab" aria-selected={scenario === s} onClick={() => setScenario(s)} className={cn("relative rounded-md px-3 py-1.5 transition-colors", scenario === s ? "text-ink" : "text-ink-faint hover:text-ink")}>
                  {scenario === s && <motion.span layoutId="scn" className="absolute inset-0 rounded-md bg-moss-wash" />}
                  <span className="relative">{SCENARIOS[s].label}</span>
                </button>
              ))}
            </div>
            <div className="flex rounded-lg border border-line p-0.5 text-xs" role="tablist" aria-label="Periodo">
              {(["completo", "proyeccion"] as const).map((p) => (
                <button key={p} role="tab" aria-selected={period === p} onClick={() => setPeriod(p)} className={cn("rounded-md px-2.5 py-1.5", period === p ? "bg-line text-ink" : "text-ink-faint")}>
                  {p === "completo" ? "8 semanas" : "Solo proyección"}
                </button>
              ))}
            </div>
          </div>
          <p className="mb-2 text-xs text-ink-soft">{SCENARIOS[scenario].description}</p>
          <CashProjectionChart data={chart} threshold={CASH_THRESHOLD} height={300} />
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-soft">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-moss-deep" /> Ingresos</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm border border-line-strong bg-line" /> Egresos</span>
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-gold" /> Saldo</span>
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 border-t border-dashed border-danger" /> Umbral</span>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={scenario}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={cn("rounded-2xl border p-4", breach.length ? "border-danger/30 bg-danger-wash/30" : "border-moss-deep/40 bg-moss-wash/30")}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                {breach.length ? <AlertTriangle className="size-4 text-danger" /> : <Check className="size-4 text-moss" />}
                {breach.length ? `${breach.length} semana${breach.length > 1 ? "s" : ""} bajo el umbral` : "Sin semanas bajo el umbral"}
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                {breach.length
                  ? `En ${breach.map((b) => `${b.week} (${usd(b.balance)})`).join(", ")} el saldo queda por debajo de ${usd(CASH_THRESHOLD)}.`
                  : `El saldo mínimo es ${usd(min.balance)} en ${min.week}.`}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="card p-4">
            <SectionTitle><span className="flex items-center gap-2"><Lightbulb className="size-4 text-moss" /> Alternativas que propone Reishi</span></SectionTitle>
            <p className="-mt-1 mb-3 text-xs text-ink-faint">
              Las tres resuelven el mismo problema. Elige una: solo esa pasa a la Bandeja de aprobaciones y las otras quedan como respaldo. Puedes cambiar de opción mientras no esté aprobada.
            </p>
            <ul className="space-y-2.5" role="radiogroup" aria-label="Alternativas para la semana 51">
              {ALTERNATIVES.filter((a) => !(summary && a.id === "prima")).map((a) => {
                const isChosen = chosen?.title === a.title;
                const locked = chosen && chosen.status === "aprobado";
                return (
                  <li key={a.id} role="radio" aria-checked={isChosen} className={cn("rounded-xl border p-3 transition-colors", isChosen ? "border-moss-deep bg-moss-wash/30" : chosen ? "border-line opacity-70" : "border-line")}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-medium text-ink">{a.title}</div>
                      {isChosen ? <Pill tone="moss"><Check className="size-3" /> Elegida</Pill> : chosen ? <Pill>Respaldo</Pill> : null}
                    </div>
                    <div className="mt-0.5 text-xs text-moss">{a.effect}</div>
                    <Sources ids={a.sourceIds} className="mt-2" />
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {isChosen ? (
                        <Link href={`/aprobaciones?id=${chosen.id}`} className="text-xs font-medium text-moss hover:underline">
                          {chosen.status === "aprobado" ? "Aprobada · ver registro" : "En la Bandeja, espera aprobación"} →
                        </Link>
                      ) : (
                        <Button size="sm" variant="secondary" disabled={!!locked} onClick={() => choose(a)}>
                          {chosen ? "Cambiar a esta" : "Elegir esta"}
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              <th className="px-4 py-2.5 font-normal">Semana</th>
              <th className="px-4 py-2.5 text-right font-normal">Ingresos</th>
              <th className="px-4 py-2.5 text-right font-normal">Egresos</th>
              <th className="px-4 py-2.5 text-right font-normal">Saldo proyectado</th>
              <th className="px-4 py-2.5 font-normal">Compromisos</th>
              <th className="px-4 py-2.5 font-normal">Cobros esperados</th>
            </tr>
          </thead>
          <tbody>
            {proj.map((w) => (
              <tr key={w.week} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-3"><div className="font-medium text-ink">{w.week}</div><div className="text-xs text-ink-faint">{w.label}</div></td>
                <td className="num px-4 py-3 text-right text-moss">{usd(w.inflow)}</td>
                <td className="num px-4 py-3 text-right text-ink-soft">{usd(w.outflow)}</td>
                <td className="px-4 py-3 text-right">
                  <span className={cn("num font-semibold", w.balance < CASH_THRESHOLD ? "text-danger" : "text-ink")}>{usd(w.balance)}</span>
                  {w.balance < CASH_THRESHOLD && <Pill tone="danger" className="ml-2">Bajo umbral</Pill>}
                </td>
                <td className="px-4 py-3 text-xs text-ink-soft">{summary ? <span className="text-ink-faint">Detalle restringido</span> : w.commitments.join(" · ")}</td>
                <td className="px-4 py-3 text-xs text-ink-soft">{w.expected.join(" · ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Sources ids={["SRC-FLUJO", "SRC-EXTRACTO-NOV", "SRC-NOMINA", "SRC-ACTA-COMITE-1124"]} className="mt-3" />
    </div>
  );
}
