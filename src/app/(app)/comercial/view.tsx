"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, CircleAlert, Lock, ShieldCheck, XCircle } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { AccessGate } from "@/components/shared/access-gate";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { PageHeader, Pill, RiskBadge, SectionTitle, SimulatedTag, Sources } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { CLIENTS, INVOICES, clientById } from "@/lib/data/finance";
import { roleById } from "@/lib/data/roles";
import { useStore } from "@/lib/store";
import { cn, usd } from "@/lib/utils";

type Verdict = "viable" | "condicionada" | "no";

const VERDICT: Record<Verdict, { label: string; tone: string; icon: typeof CheckCircle2 }> = {
  viable: { label: "Viable", tone: "text-moss border-moss-deep/50 bg-moss-wash/40", icon: CheckCircle2 },
  condicionada: { label: "Viable con condiciones", tone: "text-gold border-gold/40 bg-gold-wash/40", icon: CircleAlert },
  no: { label: "No recomendable", tone: "text-danger border-danger/40 bg-danger-wash/40", icon: XCircle },
};

export default function ComercialPage() {
  return (
    <AccessGate module="comercial">
      <Comercial />
    </AccessGate>
  );
}

function Comercial() {
  const { can, role, propose } = useStore();
  const marginsHidden = can("margenes") === "none";
  const detailHidden = can("cartera_detalle") === "none";
  const [clientId, setClientId] = useState("casa-verde");
  const [discount, setDiscount] = useState(15);
  const [terms, setTerms] = useState(30);
  const [advance, setAdvance] = useState(false);
  const [payFirst, setPayFirst] = useState(false);
  const [growth, setGrowth] = useState(0);
  const [sent, setSent] = useState(false);

  const c = clientById(clientId);
  const invs = INVOICES.filter((i) => i.clientId === clientId);
  const overdue = invs.filter((i) => i.status === "vencida");
  const overdueAmt = overdue.reduce((a, i) => a + i.amount, 0);
  const maxLate = Math.max(0, ...invs.map((i) => i.daysLate));

  const { score, margin, verdict, reasons, conditions } = (() => {
    const margin = c.marginPct - discount;
    let s = 100 - c.paymentScore + maxLate * 0.8 + (terms - 30) * 0.6 + discount * 1.2 - (advance ? 12 : 0) - (payFirst ? 15 : 0) - growth * 0.2;
    s = Math.max(5, Math.min(98, Math.round(s)));
    const verdict: Verdict = margin < 12 || s > 65 ? "no" : s > 40 || margin < 18 ? "condicionada" : "viable";
    const reasons: string[] = [];
    if (maxLate > 15) reasons.push(`Tiene ${maxLate} días de mora y ${usd(overdueAmt)} vencidos.`);
    if (margin < 12) reasons.push(`El margen quedaría en ${margin} %, por debajo del mínimo de 12 %.`);
    if (terms > 30) reasons.push(`Ampliar a ${terms} días aumenta la exposición de caja.`);
    if (growth > 0) reasons.push(`Un crecimiento de ${growth} % en volumen compensa parte del descuento.`);
    if (!reasons.length) reasons.push("Historial y condiciones dentro de la política.");
    const conditions: string[] = [];
    if (overdueAmt > 0 && !payFirst) conditions.push(`Pagar ${usd(overdueAmt)} vencidos antes de aplicar el descuento`);
    if (!advance && discount > 5) conditions.push("Anticipo del 30 % en el primer pedido");
    if (discount > 7) conditions.push("Bajar el descuento a 7 %");
    if (terms > 30) conditions.push("Mantener 30 días de plazo");
    return { score: s, margin, verdict, reasons, conditions };
  })();

  const V = VERDICT[verdict];
  const scoreTone = score > 65 ? "#F4A4A4" : score > 40 ? "#E6D18A" : "#A8B59A";

  return (
    <div>
      <PageHeader
        eyebrow="Caso 4 · Evaluador de riesgo comercial"
        title="Evaluación comercial"
        description="Antes de decir sí a un descuento o a un plazo, Reishi cruza cartera, historial y margen. Finanzas valida."
        actions={<SimulatedTag />}
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_1.15fr]">
        <div className="space-y-4">
          <div className="card p-5">
            <SectionTitle>Solicitud</SectionTitle>
            <label className="text-xs text-ink-faint" htmlFor="client">Cliente</label>
            <select id="client" value={clientId} onChange={(e) => { setClientId(e.target.value); setSent(false); }} className="mt-1 h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink">
              {CLIENTS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            {clientId === "casa-verde" && (
              <div className="mt-3 rounded-xl border border-line bg-canvas/50 p-3 text-sm text-ink-soft">
                Paula Ríos pide <b className="text-ink">15 % de descuento</b> para 2027 y mantener 30 días. Abren segunda sede en marzo.
                <Sources ids={["SRC-MAIL-DESCUENTO", "SRC-REUNION-CASAVERDE"]} className="mt-2" />
              </div>
            )}

            <div className="mt-5 space-y-5">
              <div>
                <div className="flex justify-between text-sm"><span className="text-ink-soft">Descuento</span><b className="num text-ink">{discount} %</b></div>
                <Slider className="mt-2" value={[discount]} min={0} max={20} step={1} onValueChange={(v) => { setDiscount(Array.isArray(v) ? v[0] : v); setSent(false); }} aria-label="Descuento" />
              </div>
              <div>
                <div className="flex justify-between text-sm"><span className="text-ink-soft">Crecimiento de volumen comprometido</span><b className="num text-ink">{growth} %</b></div>
                <Slider className="mt-2" value={[growth]} min={0} max={50} step={5} onValueChange={(v) => { setGrowth(Array.isArray(v) ? v[0] : v); setSent(false); }} aria-label="Crecimiento de volumen" />
              </div>
              <div>
                <div className="text-sm text-ink-soft">Plazo de pago</div>
                <div className="mt-2 flex gap-1 rounded-lg border border-line p-0.5 text-sm">
                  {[30, 45, 60].map((t) => (
                    <button key={t} onClick={() => { setTerms(t); setSent(false); }} aria-pressed={terms === t} className={cn("flex-1 rounded-md py-1.5", terms === t ? "bg-moss-wash text-ink" : "text-ink-faint hover:text-ink")}>{t} días</button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between gap-3 text-sm text-ink-soft">
                Pago de cartera vencida antes de aplicar
                <Switch checked={payFirst} onCheckedChange={(v) => { setPayFirst(v); setSent(false); }} />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm text-ink-soft">
                Anticipo del 30 % en el primer pedido
                <Switch checked={advance} onCheckedChange={(v) => { setAdvance(v); setSent(false); }} />
              </label>
            </div>
          </div>

          <div className="card p-5">
            <SectionTitle>Situación del cliente</SectionTitle>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl border border-line p-3"><div className="text-[11px] text-ink-faint">Alerta de cartera</div><div className="mt-1">{overdue.length ? <RiskBadge risk={overdue.some((o) => o.risk === "alto") ? "alto" : "medio"} /> : <Pill tone="moss">Al día</Pill>}</div></div>
              <div className="rounded-xl border border-line p-3"><div className="text-[11px] text-ink-faint">Vencido</div><div className="num mt-1 font-semibold text-ink">{detailHidden ? <span className="flex items-center gap-1 text-xs font-normal text-ink-faint"><Lock className="size-3 text-gold" />Restringido</span> : usd(overdueAmt)}</div></div>
              <div className="rounded-xl border border-line p-3"><div className="text-[11px] text-ink-faint">Volumen mensual</div><div className="num mt-1 font-semibold text-ink">{usd(c.monthlyVolume)}</div></div>
              <div className="rounded-xl border border-line p-3"><div className="text-[11px] text-ink-faint">Margen bruto actual</div><div className="num mt-1 font-semibold text-ink">{marginsHidden ? <span className="flex items-center gap-1 text-xs font-normal text-ink-faint"><Lock className="size-3 text-gold" />Restringido</span> : `${c.marginPct} %`}</div></div>
            </div>
            {!detailHidden && <Sources ids={invs.flatMap((i) => i.sourceIds).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4)} className="mt-3" />}
          </div>
        </div>

        <div className="card h-fit p-5 xl:sticky xl:top-20">
          <div className="flex items-center gap-3">
            <AgentAvatar agent="reishi" size={40} />
            <div>
              <div className="eyebrow">Recomendación de Reishi</div>
              <div className="text-xs text-ink-faint">Se recalcula al cambiar las condiciones</div>
            </div>
          </div>

          <div className="mt-5 grid items-center gap-5 sm:grid-cols-[150px_1fr]">
            <div className="relative mx-auto size-[150px]">
              <svg viewBox="0 0 120 120" className="size-full -rotate-90">
                <circle cx="60" cy="60" r="50" fill="none" stroke="#26241F" strokeWidth="10" />
                <motion.circle cx="60" cy="60" r="50" fill="none" stroke={scoreTone} strokeWidth="10" strokeLinecap="round" strokeDasharray={314} animate={{ strokeDashoffset: 314 - (314 * score) / 100, stroke: scoreTone }} transition={{ duration: 0.6 }} />
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <div className="font-heading text-3xl font-semibold text-ink"><AnimatedNumber value={score} kind="int" /></div>
                  <div className="text-[10px] uppercase tracking-wider text-ink-faint">Riesgo</div>
                </div>
              </div>
            </div>
            <div>
              <AnimatePresence mode="wait">
                <motion.div key={verdict} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className={cn("inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-base font-semibold", V.tone)}>
                  <V.icon className="size-5" /> {V.label}
                </motion.div>
              </AnimatePresence>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-lg border border-line p-2"><div className="text-[10px] text-ink-faint">Margen resultante</div><div className={cn("num font-semibold", margin < 12 ? "text-danger" : "text-ink")}>{marginsHidden ? "Restringido" : `${margin} %`}</div></div>
                <div className="rounded-lg border border-line p-2"><div className="text-[10px] text-ink-faint">Impacto mensual</div><div className="num font-semibold text-ink">{marginsHidden ? "Restringido" : `-${usd((c.monthlyVolume * discount) / 100)}`}</div></div>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="eyebrow mb-2">Por qué</div>
            <ul className="space-y-1.5 text-sm text-ink-soft">
              {reasons.map((r) => <motion.li key={r} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-moss" />{r}</motion.li>)}
            </ul>
          </div>
          {conditions.length > 0 && verdict !== "viable" && (
            <div className="mt-4">
              <div className="eyebrow mb-2 !text-gold">Condiciones para hacerla viable</div>
              <ul className="space-y-1.5 text-sm text-ink-soft">
                {conditions.map((x) => <li key={x} className="flex gap-2"><CircleAlert className="mt-0.5 size-3.5 shrink-0 text-gold" />{x}</li>)}
              </ul>
            </div>
          )}
          <div className="mt-5 rounded-xl border border-line bg-canvas/50 p-3 text-xs text-ink-soft">
            <div className="flex items-center gap-2"><ShieldCheck className="size-4 text-moss" /> Validación obligatoria de Finanzas. Ninguna condición comercial cambia sin aprobación.</div>
          </div>
          <Button
            className="mt-4 h-10 w-full"
            disabled={sent}
            onClick={() => {
              propose({
                title: `Condición comercial para ${c.name}: ${discount} % y ${terms} días`,
                kind: "condicion_comercial", agent: "Reishi", responsible: role === "director" ? roleById(role).person : "Martín Salazar",
                summary: `${V.label}. Riesgo ${score}/100.${marginsHidden ? "" : ` Margen ${margin} %.`} ${conditions.length && verdict !== "viable" ? "Condiciones: " + conditions.join("; ") + "." : ""}`,
                sourceIds: ["SRC-MAIL-DESCUENTO", "SRC-FAC-1042", "SRC-REUNION-CASAVERDE"], module: "comercial",
              });
              setSent(true);
            }}
          >
            {sent ? "Enviado a validación de Finanzas" : "Enviar a validación de Finanzas"}
          </Button>
        </div>
      </div>
    </div>
  );
}
