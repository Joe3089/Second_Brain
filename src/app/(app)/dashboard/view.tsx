"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle, ArrowRight, ArrowUpRight, Banknote, CalendarClock, HandCoins, Receipt, Scale, ShieldAlert, ShieldCheck, TrendingDown, TrendingUp,
} from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { CashProjectionChart, InOutChart } from "@/components/charts/charts";
import { Item, Stagger } from "@/components/shared/motion";
import { Kpi, PageHeader, Pill, SectionTitle, SimulatedTag, SourceChip } from "@/components/shared/kit";
import { buttonVariants } from "@/components/ui/button";
import {
  BUDGET, CASH_HISTORY, CASH_NOW, CASH_THRESHOLD, MONTHLY, WEEK_CLOSE, deviation, overdueTotal, pendingPaymentsTotal, projectCash,
} from "@/lib/data/finance";
import { roleById } from "@/lib/data/roles";
import { useStore } from "@/lib/store";
import { cn, fmtTime } from "@/lib/utils";

const ALERTS = [
  { level: "alto", title: "Caja bajo el umbral en la semana 51", detail: "Saldo proyectado de $8,750 frente a un umbral de $10,000.", href: "/caja", sourceId: "SRC-FLUJO", res: "saldo_caja" as const },
  { level: "alto", title: "Promesa incumplida de Hotel Casa Verde", detail: "$2,400 con 24 días de mora. No llegó el pago del 25 nov.", href: "/cartera", sourceId: "SRC-MAIL-PAULA", res: "cartera_detalle" as const },
  { level: "medio", title: "Precio no aprobado a Café Altura", detail: "$12.50 vs $14.00 de lista. Diferencia del 12 %.", href: "/fuentes", sourceId: "SRC-PROP-ALTURA-V3", res: "precios_negociados" as const },
  { level: "medio", title: "Posible factura duplicada de Ruta Norte", detail: "T-554-B por $750 repite concepto y monto.", href: "/pagos", sourceId: "SRC-FAC-RN-554", res: "pagos_proveedores" as const },
  { level: "medio", title: "Empaques Sierra cobra fuera de contrato", detail: "$0.50 por unidad vs $0.42 contratado.", href: "/presupuestos", sourceId: "SRC-TARIFA-SIERRA", res: "presupuesto_operativo" as const },
];

const UPCOMING = [
  { date: "1 dic", time: "9:00", title: "Comité financiero semanal", kind: "Reunión", href: "/comites", res: null },
  { date: "1 dic", time: "", title: "Vence pago Ruta Norte T-554-B · $750", kind: "Pago retenido", href: "/pagos", res: "pagos_proveedores" as const },
  { date: "2 dic", time: "", title: "Promesa de pago Restaurante Brasa · $1,200", kind: "Cobro", href: "/acuerdos", res: "cartera_detalle" as const },
  { date: "2 dic", time: "", title: "Pago Tostadora Los Andes · $2,100", kind: "Pago", href: "/pagos", res: "pagos_proveedores" as const },
  { date: "5 dic", time: "", title: "Nómina quincenal · $6,200", kind: "Compromiso", href: "/caja", res: "nomina" as const },
  { date: "5 dic", time: "", title: "Cobro Mercado El Sol · $3,100", kind: "Cobro", href: "/cartera", res: "cartera_detalle" as const },
];

const RECS = [
  { title: "Cobrar primero a Casa Verde y Café Altura", impact: "+$4,250 de caja en S49", action: "Borradores de cobro para Casa Verde y Café Altura", module: "cartera" as const, sourceIds: ["SRC-FAC-1042", "SRC-FAC-1047"] },
  { title: "Retener T-554-B hasta aclarar con Ruta Norte", impact: "Evita pagar $750 dos veces", action: "Retener pago T-554-B a Ruta Norte", module: "pagos" as const, sourceIds: ["SRC-FAC-RN-554"] },
  { title: "Contraoferta de 7 % condicionada a Casa Verde", impact: "Protege margen frente al 15 % pedido", action: "Contraoferta 7 % condicionada a Casa Verde", module: "comercial" as const, sourceIds: ["SRC-MAIL-DESCUENTO", "SRC-REUNION-CASAVERDE"] },
];

export default function DashboardPage() {
  const { role, can, propose, audit, approvals, moduleAccess, proposalByTitle } = useStore();
  const myAudit = moduleAccess("amanita") === "full" ? audit : audit.filter((e) => e.actor === roleById(role).person);
  const r = roleById(role);
  const [range, setRange] = useState<"semanal" | "mensual">("semanal");
  const [alertFilter, setAlertFilter] = useState<"todas" | "alto" | "medio">("todas");

  const cashLocked = can("saldo_caja") === "none";
  const portfolioLocked = can("cartera_detalle") === "none";
  const paymentsLocked = can("pagos_proveedores") === "none";
  const budgetLocked = can("presupuesto_operativo") === "none" && can("presupuesto_total") === "none";

  const totalBudget = BUDGET.reduce((a, b) => a + b.budget, 0);
  const totalActual = BUDGET.reduce((a, b) => a + b.actual, 0);
  const globalDev = ((totalActual - totalBudget) / totalBudget) * 100;
  const overBudget = BUDGET.filter((b) => deviation(b) > 10).length;

  const proj = useMemo(() => {
    const p = projectCash("base");
    return [...CASH_HISTORY.slice(-2).map((h) => ({ label: h.week, balance: h.balance })), ...p.map((w) => ({ label: w.week, balance: w.balance }))];
  }, []);

  const alerts = ALERTS.filter((a) => (alertFilter === "todas" || a.level === alertFilter));
  const pending = approvals.filter((a) => a.status === "pendiente").length;
  const c = WEEK_CLOSE.current;
  const p = WEEK_CLOSE.previous;
  const d = (a: number, b: number) => `${a >= b ? "+" : ""}${(((a - b) / b) * 100).toFixed(1)} % vs S47`;

  return (
    <div>
      <PageHeader
        eyebrow="Viernes 28 de noviembre · Semana 48"
        title={`Buenos días, ${r.person.split(" ")[0]}`}
        description="Así está Finanzas de Andina Alimentos hoy. Cada cifra tiene su fuente."
        actions={
          <>
            <SimulatedTag />
            <Link href="/aprobaciones" className={buttonVariants({ variant: "outline" })}>
              Bandeja <Pill tone="moss" className="ml-1">{pending}</Pill>
            </Link>
          </>
        }
      />

      {/* Briefing de Reishi */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative mb-6 overflow-hidden rounded-2xl border border-line-strong bg-gradient-to-br from-moss-wash/70 via-surface to-surface p-5"
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <AgentAvatar agent="reishi" size={64} state="ready" />
          <div className="flex-1">
            <div className="eyebrow">Reishi · resumen de la mañana</div>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink">
              {cashLocked
                ? "Hay 2 clientes con alerta de cartera y 3 decisiones esperando a Finanzas. Te muestro solo lo autorizado para tu rol."
                : "La caja aguanta hasta mediados de diciembre, pero la semana 51 cae bajo el umbral. Si cobramos Casa Verde y Café Altura esta semana, el riesgo desaparece. Encontré además un pago que podría estar duplicado."}
            </p>
          </div>
          <Link href="/reishi" className={cn(buttonVariants(), "h-10 shrink-0")}>
            Preguntarle a Reishi <ArrowRight />
          </Link>
        </div>
      </motion.div>

      {/* KPIs */}
      <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Item><Kpi label="Saldo de caja" value={CASH_NOW} icon={Banknote} hint="al 28 nov" sourceId="SRC-EXTRACTO-NOV" locked={cashLocked} /></Item>
        <Item><Kpi label="Ingresos semana" value={c.inflow} icon={TrendingUp} delta={d(c.inflow, p.inflow)} deltaGood sourceId="SRC-FLUJO" locked={cashLocked} /></Item>
        <Item><Kpi label="Egresos semana" value={c.outflow} icon={TrendingDown} delta={d(c.outflow, p.outflow)} deltaGood sourceId="SRC-FLUJO" locked={cashLocked} /></Item>
        <Item><Kpi label="Cartera vencida" value={overdueTotal} icon={HandCoins} tone="danger" delta={d(overdueTotal, p.overdue)} hint="4 facturas" sourceId="SRC-FAC-1042" locked={portfolioLocked} /></Item>
        <Item><Kpi label="Pagos pendientes" value={pendingPaymentsTotal} icon={Receipt} tone="gold" hint="4 proveedores" sourceId="SRC-OC-778" locked={paymentsLocked} /></Item>
        <Item><Kpi label="Desviación presupuesto" value={globalDev} kind="pct" icon={Scale} tone="gold" hint={`${overBudget} líneas sobre 10 %`} sourceId="SRC-PRESUPUESTO" locked={budgetLocked} /></Item>
      </Stagger>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        {/* Gráfica principal */}
        <div className="card p-4 md:p-5">
          <SectionTitle
            aside={
              <div className="flex rounded-lg border border-line p-0.5 text-xs" role="tablist">
                {(["semanal", "mensual"] as const).map((k) => (
                  <button key={k} role="tab" aria-selected={range === k} onClick={() => setRange(k)} className={cn("rounded-md px-2.5 py-1 capitalize transition-colors", range === k ? "bg-moss-wash text-ink" : "text-ink-faint hover:text-ink")}>
                    {k}
                  </button>
                ))}
              </div>
            }
          >
            Ingresos y egresos
          </SectionTitle>
          {cashLocked ? (
            <LockedChart />
          ) : (
            <>
              <div className="mb-2 flex flex-wrap gap-4 text-xs text-ink-soft">
                <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-moss" /> Ingresos</span>
                <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 border-t border-dashed border-[#D9D1C2]" /> Egresos</span>
              </div>
              <InOutChart key={range} data={range === "semanal" ? CASH_HISTORY.map((h) => ({ ...h, x: h.label })) : MONTHLY.map((m) => ({ ...m, x: m.month }))} xKey="x" />
            </>
          )}
        </div>

        {/* Proyección */}
        <div className="card p-4 md:p-5">
          <SectionTitle aside={<Link href="/caja" className="flex items-center gap-1 text-xs text-moss hover:underline">Escenarios <ArrowUpRight className="size-3" /></Link>}>
            Saldo proyectado a 4 semanas
          </SectionTitle>
          {cashLocked ? <LockedChart /> : <CashProjectionChart data={proj} threshold={CASH_THRESHOLD} height={248} />}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {/* Alertas */}
        <div className="card p-4 md:p-5">
          <SectionTitle
            aside={
              <select value={alertFilter} onChange={(e) => setAlertFilter(e.target.value as typeof alertFilter)} aria-label="Filtrar alertas" className="rounded-md border border-line bg-canvas px-2 py-1 text-xs text-ink-soft">
                <option value="todas">Todas</option>
                <option value="alto">Riesgo alto</option>
                <option value="medio">Riesgo medio</option>
              </select>
            }
          >
            Alertas y riesgos
          </SectionTitle>
          <ul className="space-y-2">
            {alerts.map((a, i) => {
              const locked = can(a.res) === "none";
              return (
                <motion.li key={a.title} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                  <Link href={a.href} className="group flex gap-3 rounded-xl border border-line p-3 transition-colors hover:border-line-strong">
                    <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg", a.level === "alto" ? "bg-danger-wash text-danger" : "bg-gold-wash text-gold")}>
                      {locked ? <ShieldAlert className="size-3.5" /> : <AlertTriangle className="size-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink">{locked ? "Alerta restringida para tu rol" : a.title}</span>
                      <span className="block text-xs text-ink-faint">{locked ? "Amanita oculta el detalle. Finanzas ya fue notificada." : a.detail}</span>
                    </span>
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </div>

        {/* Próximos compromisos */}
        <div className="card p-4 md:p-5">
          <SectionTitle aside={<CalendarClock className="size-4 text-ink-faint" />}>Próximos compromisos</SectionTitle>
          <ol className="relative ml-2 border-l border-line">
            {UPCOMING.filter((u) => !u.res || can(u.res) !== "none").map((u, i) => (
              <motion.li key={u.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 + i * 0.05 }} className="relative pb-3 pl-5 last:pb-0">
                <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full border-2 border-surface bg-moss" />
                <Link href={u.href} className="block rounded-lg px-2 py-1 hover:bg-line/40">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                    {u.date} {u.time && `· ${u.time}`} · {u.kind}
                  </div>
                  <div className="text-sm text-ink">{u.title}</div>
                </Link>
              </motion.li>
            ))}
          </ol>
        </div>

        {/* Recomendaciones + Amanita */}
        <div className="flex flex-col gap-4 lg:col-span-2 xl:col-span-1">
          <div className="card p-4 md:p-5">
            <SectionTitle aside={<AgentAvatar agent="reishi" size={22} />}>Recomendaciones de Reishi</SectionTitle>
            {!portfolioLocked && (
              <p className="-mt-1 mb-3 text-xs text-ink-faint">
                «Pedir aprobación» las envía a la <Link href="/aprobaciones" className="text-moss hover:underline">Bandeja de aprobaciones</Link>: ahí esperan tu sí. Nada se ejecuta solo.
              </p>
            )}
            {portfolioLocked && (
              <p className="flex items-start gap-2 text-sm text-ink-soft"><ShieldAlert className="mt-0.5 size-4 shrink-0 text-gold" /> Las recomendaciones de hoy usan cartera y pagos detallados. Amanita las reserva a Finanzas.</p>
            )}
            <ul className={cn("space-y-2.5", portfolioLocked && "hidden")}>
              {RECS.map((rec) => (
                <li key={rec.title} className="rounded-xl border border-line p-3">
                  <div className="text-sm font-medium text-ink">{rec.title}</div>
                  <div className="mt-0.5 text-xs text-moss">{rec.impact}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {rec.sourceIds.map((s) => <SourceChip key={s} id={s} compact />)}
                  </div>
                  {(() => {
                    const p = proposalByTitle(rec.action);
                    return p ? (
                      <Link href={`/aprobaciones?id=${p.id}`} className="mt-2.5 inline-block text-xs font-medium text-moss hover:underline">
                        {p.status === "pendiente" ? "En la Bandeja, espera aprobación" : p.status === "aprobado" ? "Aprobada" : p.status === "rechazado" ? "Descartada" : "Con cambios pedidos"} · ver →
                      </Link>
                    ) : (
                      <button
                        onClick={() => propose({ title: rec.action, kind: rec.module === "pagos" ? "pago" : rec.module === "comercial" ? "condicion_comercial" : "correo", agent: "Reishi", responsible: "Martín Salazar", summary: rec.title + ". " + rec.impact + ".", sourceIds: rec.sourceIds, module: rec.module })}
                        className="mt-2.5 text-xs font-medium text-moss hover:underline"
                        title="La Bandeja de aprobaciones guarda lo que Reishi prepara. Nada se ejecuta hasta que una persona con permiso lo apruebe."
                      >
                        Pedir aprobación →
                      </button>
                    );
                  })()}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-4 md:p-5">
            <SectionTitle aside={<Link href="/amanita" className="text-xs text-moss hover:underline">Ver todo</Link>}>
              <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-moss" /> Actividad de Amanita</span>
            </SectionTitle>
            <ul className="space-y-2">
              {myAudit.slice(0, 4).map((e) => (
                <li key={e.id} className="flex gap-2.5 text-xs">
                  <span className={cn("mt-1 size-1.5 shrink-0 rounded-full", e.result === "denegado" ? "bg-danger" : "bg-moss")} />
                  <span className="text-ink-soft"><b className="font-medium text-ink">{e.actor}</b> · {e.detail} <span className="text-ink-faint">· {fmtTime(e.at)}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function LockedChart() {
  return (
    <div className="grid h-[240px] place-items-center rounded-xl border border-dashed border-line-strong">
      <div className="flex max-w-xs flex-col items-center gap-2 text-center">
        <AgentAvatar agent="amanita" size={40} />
        <div className="text-sm font-medium text-ink">Información de caja restringida</div>
        <p className="text-xs text-ink-faint">Tu rol no ve saldos ni cuentas bancarias. Amanita lo aplica antes de recuperar datos.</p>
      </div>
    </div>
  );
}
