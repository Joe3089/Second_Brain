"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { AlertTriangle, Check, CircleX, FileQuestion, PauseCircle, Receipt, ShieldCheck, X } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { AccessGate } from "@/components/shared/access-gate";
import { Item, Stagger } from "@/components/shared/motion";
import { Kpi, PageHeader, Pill, SimulatedTag, Sources } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PAYMENTS, pendingPaymentsTotal } from "@/lib/data/finance";
import { roleById } from "@/lib/data/roles";
import { useStore } from "@/lib/store";
import type { Payment } from "@/lib/types";
import { cn, fmtDate, fmtTime, usd } from "@/lib/utils";

type PStatus = "pendiente" | "aprobado" | "rechazado" | "retenido" | "soporte";
const LABEL: Record<PStatus, { t: string; tone: "neutral" | "moss" | "danger" | "gold" }> = {
  pendiente: { t: "Pendiente", tone: "neutral" },
  aprobado: { t: "Aprobado (simulado)", tone: "moss" },
  rechazado: { t: "Rechazado", tone: "danger" },
  retenido: { t: "Retenido", tone: "gold" },
  soporte: { t: "Soporte solicitado", tone: "gold" },
};
const LOGISTICS = ["Transportes Ruta Norte", "Empaques Sierra"];

export default function PagosPage() {
  return (
    <AccessGate module="pagos">
      <Pagos />
    </AccessGate>
  );
}

function Pagos() {
  const { role, can, log } = useStore();
  const me = roleById(role).person;
  const canApprove = role === "director";
  const summary = can("pagos_proveedores") !== "full";
  const [status, setStatus] = useState<Record<string, { s: PStatus; by: string; at: string }>>({});
  const [confirm, setConfirm] = useState<Payment | null>(null);

  const list = summary ? PAYMENTS.filter((p) => LOGISTICS.includes(p.supplier)) : PAYMENTS;
  const flagged = PAYMENTS.filter((p) => p.flags.length).length;

  const act = (p: Payment, s: PStatus) => {
    setStatus((st) => ({ ...st, [p.id]: { s, by: me, at: new Date().toISOString() } }));
    const verb = { aprobado: "Aprobó", rechazado: "Rechazó", retenido: "Retuvo", soporte: "Solicitó soporte para", pendiente: "Reabrió" }[s];
    log({ actor: me, actorType: "humano", action: s === "aprobado" ? "aprobacion" : s === "rechazado" ? "rechazo" : "cambios", detail: `${verb} el pago ${p.id} a ${p.supplier} por ${usd(p.amount)}. Sin transferencia real.`, resource: "Pagos a proveedores", result: "registrado" });
    toast(`${verb} ${p.id}`, { description: "Registrado por Amanita. El prototipo nunca transfiere dinero." });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Caso 8 · Gestor de pagos y compromisos"
        title="Pagos y compromisos"
        description="Cada pago con sus soportes, su orden, su contrato y su línea de presupuesto. Reishi señala lo que falta; una persona aprueba."
        actions={<SimulatedTag />}
      />
      <Stagger className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Item><Kpi label="Pagos pendientes" value={pendingPaymentsTotal} icon={Receipt} tone="gold" hint="4 proveedores" locked={summary} /></Item>
        <Item><Kpi label="Con alertas" value={flagged} kind="int" icon={AlertTriangle} tone="danger" hint="soporte, duplicado o tarifa" /></Item>
        <Item><Kpi label="Listos para aprobar" value={1} kind="int" icon={Check} hint="Soportes completos" /></Item>
        <Item><Kpi label="Aprobados hoy" value={Object.values(status).filter((x) => x.s === "aprobado").length} kind="int" icon={ShieldCheck} hint="simulados" /></Item>
      </Stagger>

      {summary && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-gold/30 bg-gold-wash/30 px-4 py-2.5 text-sm text-ink-soft">
          <ShieldCheck className="size-4 text-gold" /> Vista operativa: solo pagos logísticos. Puedes pedir soportes, no aprobar pagos.
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {list.map((p, i) => {
          const st = status[p.id];
          const s = st?.s ?? "pendiente";
          const missing = p.supports.filter((x) => !x.ok);
          return (
            <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className={cn("card flex flex-col p-5", p.flags.length && s === "pendiente" && "border-gold/30")}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-[11px] text-ink-faint">{p.id} · vence {fmtDate(p.due)}</div>
                  <div className="mt-1 text-lg font-semibold text-ink">{p.supplier}</div>
                  <div className="text-sm text-ink-soft">{p.concept}</div>
                </div>
                <div className="text-right">
                  <div className="num font-heading text-xl font-semibold text-ink">{usd(p.amount)}</div>
                  <AnimatePresence mode="wait"><motion.span key={s} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}><Pill tone={LABEL[s].tone}>{LABEL[s].t}</Pill></motion.span></AnimatePresence>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-lg border border-line p-2"><div className="text-ink-faint">Factura</div><div className="font-mono text-ink">{p.invoiceRef}</div></div>
                <div className="rounded-lg border border-line p-2"><div className="text-ink-faint">Orden</div><div className="font-mono text-ink">{p.orderRef}</div></div>
                <div className="rounded-lg border border-line p-2"><div className="text-ink-faint">Presupuesto</div><div className="text-ink">{p.budgetLine}</div></div>
              </div>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.supports.map((x) => (
                  <li key={x.label} className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs", x.ok ? "bg-moss-wash text-moss" : "bg-danger-wash text-danger")}>
                    {x.ok ? <Check className="size-3" /> : <X className="size-3" />}{x.label}
                  </li>
                ))}
              </ul>
              {p.flags.length > 0 && (
                <div className="mt-3 flex gap-2.5 rounded-xl border border-line bg-canvas/50 p-3">
                  <AgentAvatar agent="reishi" size={26} />
                  <ul className="space-y-0.5 text-sm text-ink-soft">{p.flags.map((f) => <li key={f}>{f}</li>)}</ul>
                </div>
              )}
              <Sources ids={p.sourceIds} className="mt-3" />
              <div className="mt-4 flex flex-1 flex-wrap items-end gap-2">
                {s === "pendiente" ? (
                  <>
                    {canApprove && (
                      <Button onClick={() => setConfirm(p)}>
                        <Check /> Aprobar
                      </Button>
                    )}
                    {canApprove && <Button variant="destructive" onClick={() => act(p, "rechazado")}><CircleX /> Rechazar</Button>}
                    {p.flags.some((f) => f.includes("duplicado")) && !summary && <Button variant="outline" onClick={() => act(p, "retenido")}><PauseCircle /> Retener</Button>}
                    {missing.length > 0 && <Button variant="outline" onClick={() => act(p, "soporte")}><FileQuestion /> Solicitar {missing[0].label.toLowerCase()}</Button>}
                    {!canApprove && <span className="text-xs text-ink-faint">Solo el director financiero aprueba pagos.</span>}
                  </>
                ) : (
                  <div className="flex w-full items-center justify-between text-xs text-ink-faint">
                    <span>{LABEL[s].t} por <b className="text-ink">{st!.by}</b> · {fmtTime(st!.at)}</span>
                    <button onClick={() => act(p, "pendiente")} className="text-moss hover:underline">Deshacer</button>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="border-line-strong bg-surface">
          {confirm && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-ink">Aprobar pago a {confirm.supplier}</DialogTitle>
                <DialogDescription className="text-ink-soft">
                  {usd(confirm.amount)} · {confirm.invoiceRef} · {confirm.orderRef}. Esta aprobación es simulada: no se transfiere dinero ni se modifica ningún registro contable.
                </DialogDescription>
              </DialogHeader>
              {confirm.flags.length > 0 && (
                <div className="flex gap-2 rounded-xl border border-gold/30 bg-gold-wash/30 p-3 text-sm text-ink-soft">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-gold" /> Reishi encontró alertas: {confirm.flags.join("; ")}. ¿Aprobar de todas formas?
                </div>
              )}
              <div className="flex items-center gap-3 text-xs text-ink-faint">
                <AgentAvatar agent="amanita" size={28} /> Amanita registrará quién aprobó, cuándo y con qué soportes.
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConfirm(null)}>Cancelar</Button>
                <Button onClick={() => { act(confirm, "aprobado"); setConfirm(null); }}>Confirmar aprobación</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
