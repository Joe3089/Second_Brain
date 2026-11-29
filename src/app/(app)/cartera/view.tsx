"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CalendarClock, HandCoins, Mail, Search, ShieldCheck, Sparkles, Trash2, Users } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { AccessGate } from "@/components/shared/access-gate";
import { Item, Stagger } from "@/components/shared/motion";
import { Kpi, PageHeader, Pill, RiskBadge, SectionTitle, SimulatedTag, Sources } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { CLIENTS, INVOICES, clientById, overdueTotal, portfolioTotal } from "@/lib/data/finance";
import { roleById } from "@/lib/data/roles";
import { useStore } from "@/lib/store";
import type { Invoice } from "@/lib/types";
import { cn, fmtDate, usd } from "@/lib/utils";

function draftFor(inv: Invoice, sender: string) {
  const c = clientById(inv.clientId);
  const first = c.contact.split(" ")[0];
  if (inv.status === "por_vencer")
    return `Hola ${first},\n\nTe recordamos que la factura ${inv.id} por ${usd(inv.amount)} vence el ${fmtDate(inv.due)}. Si necesitas el soporte o tienes alguna duda, quedo atenta.\n\nGracias,\n${sender}\nAndina Alimentos`;
  if (inv.promise && inv.promise.kept === false)
    return `Hola ${first},\n\nTe escribo por la factura ${inv.id} por ${usd(inv.amount)}, vencida desde el ${fmtDate(inv.due)}. Nos habías confirmado el pago para el ${fmtDate(inv.promise.date)} y aún no lo vemos reflejado.\n\n¿Nos ayudas con una nueva fecha o con el soporte si ya salió?\n\nGracias,\n${sender}\nAndina Alimentos`;
  if (inv.promise)
    return `Hola ${first},\n\nGracias por confirmarnos el pago de la factura ${inv.id} por ${usd(inv.amount)} para el ${fmtDate(inv.promise.date)}. Te escribo para dejarlo por escrito y que tu área contable lo tenga presente.\n\nUn saludo,\n${sender}\nAndina Alimentos`;
  return `Hola ${first},\n\nLa factura ${inv.id} por ${usd(inv.amount)} venció el ${fmtDate(inv.due)} y lleva ${inv.daysLate} días pendiente. ¿Nos confirmas una fecha de pago?\n\nGracias,\n${sender}\nAndina Alimentos`;
}

export default function CarteraPage() {
  return (
    <AccessGate module="cartera">
      <Cartera />
    </AccessGate>
  );
}

function Cartera() {
  const { role, propose, log, handled, markHandled, can } = useStore();
  const [clientSel, setClientSel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [risk, setRisk] = useState<"todos" | "alto" | "medio" | "bajo">("todos");
  const [status, setStatus] = useState<"todas" | "vencida" | "por_vencer">("todas");
  const [sel, setSel] = useState<Invoice | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);
  const me = roleById(role).person;

  const rows = useMemo(
    () =>
      INVOICES.filter((i) => {
        const c = clientById(i.clientId);
        const t = q.toLowerCase();
        return (
          (risk === "todos" || i.risk === risk) &&
          (status === "todas" || i.status === status) &&
          (!t || c.name.toLowerCase().includes(t) || i.id.toLowerCase().includes(t) || c.contact.toLowerCase().includes(t))
        );
      }).sort((a, b) => b.daysLate - a.daysLate),
    [q, risk, status],
  );

  const aging = [
    { label: "Por vencer", v: INVOICES.filter((i) => i.status === "por_vencer").reduce((a, i) => a + i.amount, 0), tone: "bg-moss" },
    { label: "1-15 días", v: INVOICES.filter((i) => i.daysLate > 0 && i.daysLate <= 15).reduce((a, i) => a + i.amount, 0), tone: "bg-gold" },
    { label: "16-30 días", v: INVOICES.filter((i) => i.daysLate > 15).reduce((a, i) => a + i.amount, 0), tone: "bg-danger" },
  ];

  const open = (inv: Invoice) => {
    setSel(inv);
    setDraft(null);
    log({ actor: me, actorType: "humano", action: "consulta", detail: `Abrió el detalle de ${inv.id} (${clientById(inv.clientId).name})`, resource: "Cartera detallada", result: "permitido" });
  };

  const highRisk = [...new Set(INVOICES.filter((i) => i.risk === "alto").map((i) => i.clientId))];
  const openClient = (id: string) => {
    setClientSel(id);
    log({ actor: me, actorType: "humano", action: "consulta", detail: `Abrió la ficha del cliente ${clientById(id).name}`, resource: "Cartera detallada", result: "permitido" });
  };

  const generate = () => {
    if (!sel) return;
    setDrafting(true);
    setTimeout(() => {
      setDraft(draftFor(sel, me));
      setDrafting(false);
    }, 900);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Caso 1 · Radar de cartera y cobranza"
        title="Cartera y cobranzas"
        description="Quién debe, cuánto, desde cuándo y qué prometió. Reishi prepara los borradores; tú decides si salen."
        actions={<SimulatedTag />}
      />
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Item><Kpi label="Cartera total" value={portfolioTotal} icon={HandCoins} hint="7 facturas abiertas" /></Item>
        <Item><Kpi label="Cartera vencida" value={overdueTotal} icon={CalendarClock} tone="danger" hint="4 facturas" sourceId="SRC-FAC-1042" /></Item>
        <Item>
          <Kpi
            label="Clientes en riesgo alto"
            value={highRisk.length}
            kind="int"
            icon={Users}
            tone="danger"
            action={
              <div className="flex flex-wrap gap-1.5">
                {highRisk.map((id) => (
                  <button key={id} onClick={() => openClient(id)} className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas/60 px-2 py-1 text-xs text-ink-soft transition-colors hover:border-moss-deep hover:text-ink">
                    {clientById(id).name.replace("Hotel ", "")} <ArrowUpRight className="size-3" />
                  </button>
                ))}
              </div>
            }
          />
        </Item>
        <Item><Kpi label="Promesas activas" value={2} kind="int" icon={Mail} tone="gold" hint="1 incumplida" sourceId="SRC-MAIL-PAULA" /></Item>
      </Stagger>

      <div className="card mt-4 p-4">
        <SectionTitle>Antigüedad de la cartera</SectionTitle>
        <div className="flex h-3 overflow-hidden rounded-full bg-line">
          {aging.map((a, i) => (
            <motion.div key={a.label} className={a.tone} initial={{ width: 0 }} animate={{ width: `${(a.v / portfolioTotal) * 100}%` }} transition={{ duration: 0.9, delay: i * 0.1 }} />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-soft">
          {aging.map((a) => (
            <span key={a.label} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", a.tone)} />{a.label} <b className="num text-ink">{usd(a.v)}</b></span>
          ))}
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-line p-3 md:flex-row md:items-center">
          <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-line bg-canvas px-3">
            <Search className="size-4 text-ink-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente, contacto o factura" aria-label="Buscar en cartera" className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint" />
          </div>
          <div className="flex gap-2">
            <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Estado" className="h-9 rounded-lg border border-line bg-canvas px-2 text-sm text-ink-soft">
              <option value="todas">Todos los estados</option>
              <option value="vencida">Vencidas</option>
              <option value="por_vencer">Por vencer</option>
            </select>
            <select value={risk} onChange={(e) => setRisk(e.target.value as typeof risk)} aria-label="Riesgo" className="h-9 rounded-lg border border-line bg-canvas px-2 text-sm text-ink-soft">
              <option value="todos">Todo riesgo</option>
              <option value="alto">Alto</option>
              <option value="medio">Medio</option>
              <option value="bajo">Bajo</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                <th className="px-4 py-2.5 font-normal">Cliente</th>
                <th className="px-4 py-2.5 font-normal">Factura</th>
                <th className="px-4 py-2.5 text-right font-normal">Monto</th>
                <th className="px-4 py-2.5 font-normal">Vence</th>
                <th className="px-4 py-2.5 text-right font-normal">Mora</th>
                <th className="px-4 py-2.5 font-normal">Promesa</th>
                <th className="px-4 py-2.5 font-normal">Riesgo</th>
                <th className="px-4 py-2.5 font-normal">Estado</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {rows.map((inv) => {
                  const c = clientById(inv.clientId);
                  return (
                    <motion.tr
                      key={inv.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => open(inv)}
                      onKeyDown={(e) => e.key === "Enter" && open(inv)}
                      tabIndex={0}
                      className="cursor-pointer border-b border-line/60 transition-colors last:border-0 hover:bg-line/30 focus-visible:bg-line/40 focus-visible:outline-none"
                    >
                      <td className="px-4 py-3"><div className="font-medium text-ink">{c.name}</div><div className="text-xs text-ink-faint">{c.contact} · {c.contactRole}</div></td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-soft">{inv.id}</td>
                      <td className="num px-4 py-3 text-right font-medium text-ink">{usd(inv.amount)}</td>
                      <td className="px-4 py-3 text-ink-soft">{fmtDate(inv.due)}</td>
                      <td className={cn("num px-4 py-3 text-right", inv.daysLate > 15 ? "text-danger" : inv.daysLate > 0 ? "text-gold" : "text-ink-faint")}>{inv.daysLate ? `${inv.daysLate} d` : "-"}</td>
                      <td className="px-4 py-3 text-xs">
                        {inv.promise ? (
                          <span className={inv.promise.kept === false ? "text-danger" : "text-gold"}>{fmtDate(inv.promise.date)} · {inv.promise.kept === false ? "incumplida" : "pendiente"}</span>
                        ) : <span className="text-ink-faint">Sin promesa</span>}
                      </td>
                      <td className="px-4 py-3"><RiskBadge risk={inv.risk} /></td>
                      <td className="px-4 py-3">
                        {handled[inv.id] ? <Pill tone="moss">{handled[inv.id]}</Pill> : inv.status === "vencida" ? <Pill tone="danger">Vencida</Pill> : <Pill>Por vencer</Pill>}
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
          {rows.length === 0 && <div className="p-8 text-center text-sm text-ink-faint">Ninguna factura coincide con los filtros.</div>}
        </div>
      </div>

      <Sheet open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto border-line bg-surface sm:max-w-lg">
          {sel && (() => {
            const c = clientById(sel.clientId);
            const others = INVOICES.filter((i) => i.clientId === c.id && i.id !== sel.id);
            return (
              <>
                <SheetHeader className="border-b border-line">
                  <div className="eyebrow">{sel.id} · {c.segment}</div>
                  <SheetTitle className="font-heading text-xl text-ink">{c.name}</SheetTitle>
                  <SheetDescription className="text-ink-soft">{c.contact} · {c.contactRole} · plazo {c.terms} días</SheetDescription>
                </SheetHeader>
                <div className="space-y-4 px-4 pb-6">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl border border-line p-3"><div className="text-[11px] text-ink-faint">Monto</div><div className="num font-heading text-lg font-semibold text-ink">{usd(sel.amount)}</div></div>
                    <div className="rounded-xl border border-line p-3"><div className="text-[11px] text-ink-faint">Mora</div><div className="num font-heading text-lg font-semibold text-ink">{sel.daysLate} d</div></div>
                    <div className="rounded-xl border border-line p-3"><div className="text-[11px] text-ink-faint">Score de pago</div><div className="num font-heading text-lg font-semibold text-ink">{c.paymentScore}</div></div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-line bg-canvas/50 p-3">
                    <AgentAvatar agent="reishi" size={30} />
                    <p className="text-sm text-ink-soft">{sel.note}</p>
                  </div>
                  {others.length > 0 && (
                    <div className="text-xs text-ink-soft">Otras facturas abiertas: {others.map((o) => `${o.id} (${usd(o.amount)})`).join(", ")}</div>
                  )}
                  <div>
                    <div className="eyebrow mb-2">Fuentes</div>
                    <Sources ids={sel.sourceIds} />
                  </div>
                  <div className="rounded-2xl border border-line-strong p-4">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-ink">Borrador de seguimiento</div>
                      <Pill tone="gold">No se envía</Pill>
                    </div>
                    {!draft ? (
                      <Button className="mt-3 w-full" onClick={generate} disabled={drafting}>
                        {drafting ? <><span className="size-1.5 rounded-full bg-signal signal-dot" /> Reishi está redactando con el contexto del cliente</> : <><Sparkles /> Generar borrador contextualizado</>}
                      </Button>
                    ) : (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={10} className="mt-3 border-line bg-canvas text-sm leading-relaxed" aria-label="Borrador editable" />
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            onClick={() => {
                              propose({ title: `Cobro a ${c.name} por ${sel.id}`, kind: "correo", agent: "Reishi", responsible: me, amount: sel.amount, summary: `Borrador editado por ${me}. Pendiente de aprobación antes de cualquier envío.`, body: draft, sourceIds: sel.sourceIds, module: "cartera" });
                              markHandled(sel.id, "Borrador en bandeja");
                              setSel(null);
                            }}
                          >
                            Pedir aprobación
                          </Button>
                          <Button variant="outline" onClick={generate}>Regenerar</Button>
                          <Button
                            variant="ghost"
                            onClick={() => {
                              log({ actor: me, actorType: "humano", action: "descarte", detail: `Descartó el borrador de cobro para ${c.name} (${sel.id})`, result: "registrado" });
                              setDraft(null);
                            }}
                          >
                            <Trash2 /> Descartar
                          </Button>
                        </div>
                      </motion.div>
                    )}
                    <p className="mt-3 flex items-start gap-2 text-[11px] text-ink-faint"><ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-moss" />El prototipo nunca envía correos reales. La aprobación queda registrada por Amanita.</p>
                  </div>
                </div>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>

      <Sheet open={!!clientSel} onOpenChange={(o) => !o && setClientSel(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto border-line bg-surface sm:max-w-lg">
          {clientSel && (() => {
            const c = clientById(clientSel);
            const invs = INVOICES.filter((i) => i.clientId === c.id);
            const owed = invs.reduce((a, i) => a + i.amount, 0);
            const late = invs.filter((i) => i.status === "vencida").reduce((a, i) => a + i.amount, 0);
            const marginOk = can("margenes") !== "none";
            return (
              <>
                <SheetHeader className="border-b border-line">
                  <div className="eyebrow">Ficha de cliente · {c.segment}</div>
                  <SheetTitle className="font-heading text-xl text-ink">{c.name}</SheetTitle>
                  <SheetDescription className="text-ink-soft">{c.contact} · {c.contactRole} · plazo pactado {c.terms} días</SheetDescription>
                </SheetHeader>
                <div className="space-y-4 p-4">
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { l: "Saldo abierto", v: usd(owed) },
                      { l: "Vencido", v: usd(late) },
                      { l: "Compra mensual", v: usd(c.monthlyVolume) },
                      { l: "Margen", v: marginOk ? `${c.marginPct} %` : "Restringido" },
                      { l: "Puntaje de pago", v: `${c.paymentScore} / 100` },
                      { l: "Facturas abiertas", v: String(invs.length) },
                    ].map((k) => (
                      <div key={k.l} className="rounded-xl border border-line bg-canvas/50 p-3">
                        <div className="text-[11px] text-ink-faint">{k.l}</div>
                        <div className="num mt-0.5 font-medium text-ink">{k.v}</div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="eyebrow mb-2">Facturas</div>
                    <ul className="space-y-2">
                      {invs.map((i) => (
                        <li key={i.id}>
                          <button onClick={() => { setClientSel(null); open(i); }} className="flex w-full items-center justify-between gap-2 rounded-xl border border-line p-3 text-left transition-colors hover:border-line-strong">
                            <span>
                              <span className="block text-sm font-medium text-ink">{i.id} · {usd(i.amount)}</span>
                              <span className="block text-xs text-ink-faint">Vence {fmtDate(i.due)}{i.daysLate > 0 ? ` · ${i.daysLate} días de mora` : ""}</span>
                            </span>
                            <RiskBadge risk={i.risk} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {invs.some((i) => i.promise) && (
                    <div>
                      <div className="eyebrow mb-2">Promesas de pago</div>
                      {invs.filter((i) => i.promise).map((i) => (
                        <div key={i.id} className="rounded-xl border border-line p-3 text-sm text-ink-soft">
                          {i.promise!.by} prometió pagar {i.id} el {fmtDate(i.promise!.date)} ·{" "}
                          <span className={i.promise!.kept === false ? "text-danger" : "text-gold"}>{i.promise!.kept === false ? "incumplida" : "por confirmar"}</span>
                          <Sources ids={[i.promise!.sourceId]} className="mt-2" />
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="flex items-start gap-2 text-xs text-ink-faint"><ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-moss" /> Consulta registrada por Amanita. Datos simulados.</p>
                </div>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>
      <p className="mt-3 text-xs text-ink-faint">{CLIENTS.length} clientes ficticios de Andina Alimentos.</p>
    </div>
  );
}
