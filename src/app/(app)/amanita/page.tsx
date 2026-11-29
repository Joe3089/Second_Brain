"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Ban, Check, Download, Eye, FileCheck2, Search, ShieldCheck, UserCog } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { AccessGate } from "@/components/shared/access-gate";
import { Item, Stagger } from "@/components/shared/motion";
import { Kpi, PageHeader, Pill, SectionTitle, SimulatedTag } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PERMISSIONS, RESOURCES, ROLES, roleById } from "@/lib/data/roles";
import { useStore } from "@/lib/store";
import type { AuditEntry, ResourceId } from "@/lib/types";
import { cn, fmtTime } from "@/lib/utils";

const ACTION_LABEL: Record<AuditEntry["action"], string> = {
  consulta: "Consulta",
  propuesta: "Propuesta",
  aprobacion: "Aprobación",
  rechazo: "Rechazo",
  cambios: "Cambios",
  acceso_denegado: "Acceso denegado",
  cambio_rol: "Cambio de rol",
  lectura: "Lectura",
  descarte: "Descarte",
};

const ACCESS_CELL = {
  full: { t: "Ver", c: "bg-moss-wash text-moss", icon: Eye },
  summary: { t: "Resumen", c: "bg-gold-wash text-gold", icon: FileCheck2 },
  none: { t: "Bloqueado", c: "bg-danger-wash text-danger", icon: Ban },
};

export default function AmanitaPage() {
  return (
    <AccessGate module="amanita">
      <Amanita />
    </AccessGate>
  );
}

function Amanita() {
  const { audit, role, setRole, moduleAccess, can, log } = useStore();
  const me = roleById(role).person;
  const full = moduleAccess("amanita") === "full";
  const [q, setQ] = useState("");
  const [action, setAction] = useState<AuditEntry["action"] | "todas">("todas");
  const [actorType, setActorType] = useState<"todos" | "humano" | "agente">("todos");
  const [probe, setProbe] = useState<ResourceId | null>(null);

  const scoped = useMemo(() => (full ? audit : audit.filter((e) => e.actor === me || e.detail.includes(roleById(role).label))), [audit, full, me, role]);
  const rows = scoped.filter((e) => (action === "todas" || e.action === action) && (actorType === "todos" || e.actorType === actorType) && (!q || (e.actor + e.detail + (e.resource ?? "")).toLowerCase().includes(q.toLowerCase())));

  const exportCsv = () => {
    const header = "id,fecha,actor,tipo,accion,recurso,resultado,detalle";
    const lines = rows.map((e) => [e.id, e.at, e.actor, e.actorType, ACTION_LABEL[e.action], e.resource ?? "", e.result, `"${e.detail.replace(/"/g, "'")}"`].join(","));
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "auditoria-amanita-simulada.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const runProbe = (r: ResourceId) => {
    setProbe(r);
    const access = can(r);
    const label = RESOURCES.find((x) => x.id === r)!.label;
    log({ actor: me, actorType: "humano", action: access === "none" ? "acceso_denegado" : "consulta", detail: `Prueba de acceso a «${label}»: ${access === "full" ? "permitido" : access === "summary" ? "solo resumen" : "denegado"}`, resource: label, result: access === "none" ? "denegado" : "permitido" });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Caso 6 · Guardián de permisos y privacidad"
        title="Auditoría de Amanita"
        description="La capa debajo de todos los honguitos. Revisa permisos antes de recuperar datos y deja registro de quién hizo qué, cuándo y con qué información."
        actions={<SimulatedTag />}
      />

      <div className="card mb-4 flex flex-col gap-4 overflow-hidden p-5 md:flex-row md:items-center">
        <AgentAvatar agent="amanita" size={72} />
        <div className="flex-1">
          <div className="font-heading text-lg font-semibold text-ink">Amanita · Seguridad y gobierno</div>
          <p className="mt-1 text-sm text-ink-soft">Funciona sola, sin que se lo pidas. Ningún agente lee una fuente sin permiso, y Human OS queda aislado para todos.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm">
          <span className="size-2 rounded-full bg-moss" /> Rol actual: <b className="text-ink">{roleById(role).label}</b>
        </div>
      </div>

      <Stagger className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Item><Kpi label="Eventos registrados" value={scoped.length} kind="int" icon={ShieldCheck} /></Item>
        <Item><Kpi label="Accesos bloqueados" value={scoped.filter((e) => e.result === "denegado").length} kind="int" icon={Ban} tone="danger" /></Item>
        <Item><Kpi label="Propuestas de agentes" value={scoped.filter((e) => e.action === "propuesta").length} kind="int" icon={FileCheck2} tone="gold" /></Item>
        <Item><Kpi label="Decisiones humanas" value={scoped.filter((e) => ["aprobacion", "rechazo", "cambios"].includes(e.action)).length} kind="int" icon={Check} /></Item>
      </Stagger>

      <Tabs defaultValue="registro">
        <TabsList className="mb-4">
          <TabsTrigger value="registro">Registro</TabsTrigger>
          <TabsTrigger value="matriz">Matriz de permisos</TabsTrigger>
          <TabsTrigger value="prueba">Probar un acceso</TabsTrigger>
        </TabsList>

        <TabsContent value="registro">
          {!full && <div className="mb-3 text-xs text-ink-faint">Ves solo los eventos relacionados contigo. El registro completo es de la dirección financiera.</div>}
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-line p-3 md:flex-row">
              <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-line bg-canvas px-3">
                <Search className="size-4 text-ink-faint" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar actor, recurso o detalle" aria-label="Buscar en auditoría" className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint" />
              </div>
              <select value={actorType} onChange={(e) => setActorType(e.target.value as typeof actorType)} aria-label="Tipo de actor" className="h-9 rounded-lg border border-line bg-canvas px-2 text-sm text-ink-soft">
                <option value="todos">Humanos y agentes</option>
                <option value="humano">Humanos</option>
                <option value="agente">Agentes</option>
              </select>
              <select value={action} onChange={(e) => setAction(e.target.value as typeof action)} aria-label="Acción" className="h-9 rounded-lg border border-line bg-canvas px-2 text-sm text-ink-soft">
                <option value="todas">Todas las acciones</option>
                {Object.entries(ACTION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <Button variant="outline" onClick={exportCsv}><Download /> CSV</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                    <th className="px-4 py-2.5 font-normal">Cuándo</th>
                    <th className="px-4 py-2.5 font-normal">Quién</th>
                    <th className="px-4 py-2.5 font-normal">Acción</th>
                    <th className="px-4 py-2.5 font-normal">Detalle</th>
                    <th className="px-4 py-2.5 font-normal">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {rows.map((e) => (
                      <motion.tr key={e.id} layout initial={{ opacity: 0, backgroundColor: "rgba(94,234,212,0.08)" }} animate={{ opacity: 1, backgroundColor: "rgba(0,0,0,0)" }} transition={{ duration: 1.2 }} className="border-b border-line/60 last:border-0">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink-faint">{fmtTime(e.at)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {e.actorType === "agente" ? <AgentAvatar agent={e.actor === "Amanita" ? "amanita" : "reishi"} size={22} /> : <span className="grid size-[22px] place-items-center rounded-full bg-line text-[9px] text-ink-soft"><UserCog className="size-3" /></span>}
                            <span className="text-ink">{e.actor}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3"><Pill tone={e.action === "acceso_denegado" ? "danger" : e.action === "propuesta" ? "gold" : e.action === "aprobacion" ? "moss" : "neutral"}>{ACTION_LABEL[e.action]}</Pill></td>
                        <td className="px-4 py-3 text-ink-soft">{e.detail}{e.resource && <span className="text-ink-faint"> · {e.resource}</span>}</td>
                        <td className={cn("px-4 py-3 text-xs", e.result === "denegado" ? "text-danger" : e.result === "permitido" ? "text-moss" : "text-ink-faint")}>{e.result}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="matriz">
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="p-3 text-left font-mono text-[10px] font-normal uppercase tracking-wider text-ink-faint">Recurso</th>
                  {ROLES.map((r) => (
                    <th key={r.id} className={cn("p-3 text-center", r.id === role && "bg-moss-wash/40")}>
                      <button onClick={() => setRole(r.id)} className="text-xs font-medium text-ink hover:text-moss">{r.label}</button>
                      <div className="text-[10px] font-normal text-ink-faint">{r.id === role ? "rol actual" : "simular"}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RESOURCES.map((res) => (
                  <tr key={res.id} className="border-b border-line/60 last:border-0">
                    <td className="p-3"><div className="text-ink">{res.label}</div><div className="text-[11px] text-ink-faint">{res.hint}</div></td>
                    {ROLES.map((r) => {
                      const a = ACCESS_CELL[PERMISSIONS[r.id][res.id]];
                      return (
                        <td key={r.id} className={cn("p-3 text-center", r.id === role && "bg-moss-wash/20")}>
                          <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]", a.c)}><a.icon className="size-3" />{a.t}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-ink-faint">Ejemplo: Ventas ve la bandera «Alerta de cartera» de un cliente, pero no montos, márgenes ni nómina. Operaciones ve presupuesto operativo sin precios negociados.</p>
        </TabsContent>

        <TabsContent value="prueba">
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <div className="card p-4">
              <SectionTitle>Como {roleById(role).label}, pedir acceso a:</SectionTitle>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {RESOURCES.map((r) => (
                  <button key={r.id} onClick={() => runProbe(r.id)} className={cn("rounded-xl border p-2.5 text-left text-sm transition-colors", probe === r.id ? "border-moss-deep bg-moss-wash/30 text-ink" : "border-line text-ink-soft hover:border-line-strong hover:text-ink")}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="card p-5">
              <AnimatePresence mode="wait">
                {probe ? (
                  <motion.div key={probe + role} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    {(() => {
                      const a = can(probe);
                      const res = RESOURCES.find((x) => x.id === probe)!;
                      const cell = ACCESS_CELL[a];
                      return (
                        <>
                          <div className="flex items-center gap-3">
                            <AgentAvatar agent="amanita" size={44} />
                            <div>
                              <div className="eyebrow">Respuesta de Amanita</div>
                              <div className={cn("mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium", cell.c)}><cell.icon className="size-4" />{a === "full" ? "Acceso permitido" : a === "summary" ? "Solo resumen" : "Acceso denegado"}</div>
                            </div>
                          </div>
                          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
                            {probe === "human_os"
                              ? "Human OS es el espacio personal de cada persona. Ningún agente empresarial ni rol puede leerlo, tampoco la dirección."
                              : a === "full"
                                ? `${roleById(role).label} puede ver ${res.label.toLowerCase()}. La consulta queda registrada con fecha y fuente.`
                                : a === "summary"
                                  ? `${roleById(role).label} recibe una versión resumida de ${res.label.toLowerCase()}: banderas y totales, sin documentos ni cifras sensibles.`
                                  : `${res.label} no está autorizado para ${roleById(role).label}. Reishi tampoco lo leerá por ti. Si lo necesitas, pide acceso a la dirección financiera.`}
                          </p>
                          <p className="mt-3 text-xs text-ink-faint">Evento añadido al registro.</p>
                        </>
                      );
                    })()}
                  </motion.div>
                ) : (
                  <motion.p key="empty" className="text-sm text-ink-faint">Elige un recurso para ver cómo responde Amanita.</motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
