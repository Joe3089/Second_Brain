"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, FileSpreadsheet, HardDrive, Landmark, Lock, Mail, MessageCircle,
  MessagesSquare, ShieldCheck, Sparkles,
} from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { MyceliumLockup, MyceliumMark } from "@/components/brand/mark";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PERMISSIONS, RESOURCES, ROLES, roleById } from "@/lib/data/roles";
import { useStore } from "@/lib/store";
import type { NotifyLevel, RoleId } from "@/lib/types";
import { cn } from "@/lib/utils";

const PHASES = ["Tu rol", "A · Entrevista", "B · Fuentes y permisos", "C · Tu primer día"];

const QUESTIONS = [
  { q: "¿Qué necesitas tener claro cada semana?", options: ["Liquidez y caja", "Cartera vencida", "Desviaciones de presupuesto", "Preparar el comité"], multi: true },
  { q: "¿Qué pregunta te hacen una y otra vez y te interrumpe?", options: ["¿Ya pagó tal cliente?", "¿Cuánta caja tenemos?", "¿Qué precio le dimos?", "¿Quién aprobó este pago?"], multi: true },
  { q: "¿Qué señal debería alertarte primero?", options: ["Caja bajo $10,000", "Mora mayor a 15 días", "Tarifa fuera de contrato", "Factura duplicada"], multi: false, note: "Elige una sola: será tu prioridad 1. Reishi sigue vigilando las demás, pero te las muestra después." },
  { q: "¿Qué puede preparar Reishi por su cuenta?", options: ["Borradores de cobro", "Informes y actas", "Comparar documentos", "Proyecciones de caja"], multi: true, note: "Enviar correos, pagar o cambiar condiciones siempre requiere tu aprobación. Eso no se puede desactivar." },
  { q: "¿Cuándo quieres que Reishi te interrumpa?", options: ["Solo alertas críticas", "Críticas y advertencias", "Todas las señales"], multi: false, note: "Lo que puede ver tu rol no se elige aquí: lo define el administrador y Amanita lo aplica. Human OS queda aislado para todos los agentes empresariales." },
];

const CONNECTORS = [
  { id: "gmail", label: "Gmail", icon: Mail, scope: "Etiquetas: Clientes, Proveedores, Cobranza", docs: 1240 },
  { id: "drive", label: "Google Drive", icon: HardDrive, scope: "Carpetas: Contratos, Actas, Órdenes", docs: 386 },
  { id: "sheets", label: "Hojas de cálculo", icon: FileSpreadsheet, scope: "Flujo 2026, Presupuesto, Lista de precios", docs: 24 },
  { id: "whatsapp", label: "WhatsApp Business", icon: MessageCircle, scope: "Chats con clientes etiquetados", docs: 512 },
  { id: "calendar", label: "Google Calendar", icon: CalendarDays, scope: "Comités y reuniones con clientes", docs: 96 },
  { id: "slack", label: "Slack", icon: MessagesSquare, scope: "#finanzas, #operaciones", docs: 830 },
  { id: "contable", label: "Sistema contable", icon: Landmark, scope: "Facturas, extractos (exportación CSV)", docs: 2150 },
];

const DAY1: Record<RoleId, { title: string; detail: string; tag: string; href: string }[]> = {
  director: [
    { title: "Promesa incumplida de Hotel Casa Verde", detail: "Paula Ríos prometió pagar $2,400 el 25 nov. El pago no aparece en el extracto. Hay un borrador de seguimiento listo.", tag: "Compromiso abierto", href: "/cartera" },
    { title: "Precio de Café Altura sin aprobación", detail: "La propuesta v3 dice $12.50 por kilo; la lista v7 dice $14.00. Diferencia del 12 % sin aprobación formal.", tag: "Conflicto de versiones", href: "/fuentes" },
    { title: "Comité del lunes 1 dic listo para revisar", detail: "Agenda de 5 puntos con fuentes. La caja de la semana 51 cae bajo el umbral de $10,000.", tag: "Próxima reunión", href: "/comites" },
  ],
  analista: [
    { title: "Caja bajo el umbral en la semana 51", detail: "Saldo proyectado de $8,750 por nómina y prima de diciembre.", tag: "Alerta de liquidez", href: "/caja" },
    { title: "Empaques Sierra cobra fuera de contrato", detail: "$0.50 por unidad vs $0.42 contratado, sin adenda firmada.", tag: "Conflicto de versiones", href: "/presupuestos" },
    { title: "Posible factura duplicada de Ruta Norte", detail: "T-554 y T-554-B: mismo concepto, monto y semana. $750 en riesgo.", tag: "Pago a revisar", href: "/pagos" },
  ],
  cobranzas: [
    { title: "Promesa incumplida de Hotel Casa Verde", detail: "$2,400 con 24 días de mora. Borrador de seguimiento listo para tu revisión.", tag: "Compromiso abierto", href: "/cartera" },
    { title: "Café Altura opera con 45 días sin aprobación", detail: "El contrato dice 30 días. El acta del 28 oct no aprueba el cambio.", tag: "Acuerdo no formalizado", href: "/acuerdos" },
    { title: "Brasa prometió pagar el 2 dic por WhatsApp", detail: "Compromiso sin confirmación escrita. Conviene confirmarlo.", tag: "Promesa por confirmar", href: "/acuerdos" },
  ],
  ventas: [
    { title: "Hotel Casa Verde tiene alerta de cartera", detail: "Antes de responder la solicitud de 15 % de descuento, Finanzas debe validar. Ves la bandera, no los montos.", tag: "Bandera de cartera", href: "/comercial" },
    { title: "Café Altura: el plazo vigente es 30 días", detail: "Los 45 días se conversaron por WhatsApp pero no se aprobaron. Hay un borrador de respuesta.", tag: "Acuerdo no formalizado", href: "/acuerdos" },
    { title: "Llamada con Paula Ríos resumida", detail: "Abre segunda sede en marzo y quiere concentrar compras. Min 12:40 de la llamada.", tag: "Contexto comercial", href: "/reishi" },
  ],
  operaciones: [
    { title: "Empaques Sierra cobra fuera de contrato", detail: "$0.50 por unidad vs $0.42 contratado. Falta adenda firmada.", tag: "Conflicto de versiones", href: "/presupuestos" },
    { title: "Falta acta de recepción de OC-781", detail: "El pago a Molinos del Valle está detenido hasta que bodega firme la recepción.", tag: "Soporte faltante", href: "/pagos" },
    { title: "Posible factura duplicada de Ruta Norte", detail: "T-554-B repite concepto y monto. Reishi propone retener el pago.", tag: "Pago a revisar", href: "/pagos" },
  ],
};

/** El nonce remonta el flujo al reiniciar la demo: Next 16 conserva el estado de rutas ya visitadas */
export function Onboarding() {
  const { resetNonce } = useStore();
  return <OnboardingFlow key={resetNonce} />;
}

const NOTIFY_MAP: Record<string, NotifyLevel> = {
  "Solo alertas críticas": "critica",
  "Críticas y advertencias": "advertencia",
  "Todas las señales": "informativa",
};

function OnboardingFlow() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { ready, onboarded, completeOnboarding } = useStore();
  const [phase, setPhase] = useState(0);
  const [role, setRole] = useState<RoleId>("director");
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string[]>>({ 0: ["Liquidez y caja", "Cartera vencida"], 2: ["Caja bajo $10,000"], 4: ["Críticas y advertencias"] });
  const [conn, setConn] = useState<Record<string, boolean>>({ gmail: true, drive: true, sheets: true, whatsapp: true, calendar: true, slack: false, contable: true });
  const [scan, setScan] = useState(0);

  useEffect(() => {
    if (ready && onboarded) router.replace("/dashboard");
  }, [ready, onboarded, router]);

  // Escaneo simulado de fuentes
  const scanning = phase === 2 && scan > 0 && scan < 100;
  useEffect(() => {
    if (!scanning) return;
    const t = setTimeout(() => setScan((s) => Math.min(100, s + (reduce ? 100 : 4))), 50);
    return () => clearTimeout(t);
  }, [scanning, scan, reduce]);

  const totalDocs = useMemo(() => CONNECTORS.filter((c) => conn[c.id]).reduce((a, c) => a + c.docs, 0), [conn]);
  const r = roleById(role);

  const toggleAnswer = (opt: string) =>
    setAnswers((a) => {
      const cur = a[qi] ?? [];
      if (!QUESTIONS[qi].multi) return { ...a, [qi]: [opt] };
      return { ...a, [qi]: cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt] };
    });

  const finish = () => {
    completeOnboarding(role, { notifyLevel: NOTIFY_MAP[answers[4]?.[0] ?? ""] ?? "advertencia", topSignal: answers[2]?.[0] ?? "Caja bajo $10,000" });
    router.push("/dashboard");
  };

  return (
    <div className="grain relative min-h-screen overflow-hidden">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6 md:px-8">
        <header className="flex items-center justify-between">
          <MyceliumLockup />
          <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-ink-faint">Prototipo · datos simulados</span>
        </header>

        {/* Progreso por fases */}
        <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Progreso del onboarding">
          {PHASES.map((p, i) => (
            <li key={p}>
              <div className="h-1 overflow-hidden rounded-full bg-line">
                <motion.div className="h-full bg-moss" initial={false} animate={{ width: i < phase ? "100%" : i === phase ? "50%" : "0%" }} transition={{ duration: 0.5 }} />
              </div>
              <div className={cn("mt-2 hidden font-mono text-[10px] uppercase tracking-wider sm:block", i <= phase ? "text-moss" : "text-ink-faint")}>{p}</div>
            </li>
          ))}
        </ol>

        <div className="flex flex-1 items-start py-8 md:items-center">
          <AnimatePresence mode="wait">
            {phase === 0 && (
              <motion.section key="p0" className="w-full" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
                <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
                  <div>
                    <div className="eyebrow">Andina Alimentos · Finanzas</div>
                    <h1 className="mt-3 text-4xl font-semibold leading-[1.05] text-ink md:text-5xl">
                      Tu empresa ya sabe.
                      <br />
                      <span className="text-moss">Mycelium hace que lo recuerde.</span>
                    </h1>
                    <p className="mt-4 max-w-md text-ink-soft">
                      Reishi investiga tus fuentes y te prepara recomendaciones con evidencia. Amanita cuida los permisos y deja registro de todo. Tú das el sí.
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                      <AgentAvatar agent="reishi" size={44} />
                      <AgentAvatar agent="amanita" size={44} />
                      <span className="text-sm text-ink-faint">Te acompañan en 8 minutos de configuración.</span>
                    </div>
                  </div>
                  <div className="card p-4">
                    <div className="eyebrow mb-3">¿Con qué rol entras hoy?</div>
                    <div className="space-y-1.5">
                      {ROLES.map((x) => (
                        <button
                          key={x.id}
                          onClick={() => setRole(x.id)}
                          className={cn(
                            "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all",
                            role === x.id ? "border-moss-deep bg-moss-wash/50" : "border-line hover:border-line-strong",
                          )}
                        >
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-line font-mono text-xs text-ink-soft">{x.initials}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium text-ink">{x.label} <span className="font-normal text-ink-faint">· {x.person}</span></span>
                            <span className="block text-xs text-ink-faint">{x.description}</span>
                          </span>
                          <span className={cn("mt-1 grid size-4 place-items-center rounded-full border", role === x.id ? "border-moss bg-moss" : "border-line-strong")}>
                            {role === x.id && <Check className="size-3 text-canvas" />}
                          </span>
                        </button>
                      ))}
                    </div>
                    <Button className="mt-4 h-10 w-full" onClick={() => setPhase(1)}>
                      Empezar entrevista <ArrowRight />
                    </Button>
                  </div>
                </div>
              </motion.section>
            )}

            {phase === 1 && (
              <motion.section key="p1" className="mx-auto w-full max-w-2xl" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
                <div className="eyebrow">Fase A · Entrevista inicial · {qi + 1} de {QUESTIONS.length}</div>
                <div className="mt-4 flex items-start gap-3">
                  <AgentAvatar agent="reishi" size={44} />
                  <AnimatePresence mode="wait">
                    <motion.div key={qi} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="card flex-1 rounded-tl-sm p-4">
                      <div className="text-xs text-ink-faint">Reishi · Finanzas</div>
                      <p className="mt-1 text-lg font-medium text-ink">{QUESTIONS[qi].q}</p>
                      {qi === 0 && <p className="mt-1 text-sm text-ink-soft">Hola, {r.person.split(" ")[0]}. Con tus respuestas ajusto lo que te muestro y lo que te pregunto.</p>}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <div className="mt-3 pl-14 font-mono text-[10px] uppercase tracking-wider text-ink-faint">{QUESTIONS[qi].multi ? "Puedes elegir varias" : "Elige una"}</div>
                <div className="mt-2 flex flex-wrap gap-2 pl-14" role={QUESTIONS[qi].multi ? "group" : "radiogroup"} aria-label={QUESTIONS[qi].q}>
                  {QUESTIONS[qi].options.map((o) => {
                    const on = (answers[qi] ?? []).includes(o);
                    const single = !QUESTIONS[qi].multi;
                    return (
                      <button
                        key={o}
                        onClick={() => toggleAnswer(o)}
                        role={single ? "radio" : undefined}
                        aria-checked={single ? on : undefined}
                        aria-pressed={single ? undefined : on}
                        className={cn("rounded-full border px-3.5 py-2 text-sm transition-all", on ? "border-moss bg-moss text-canvas" : "border-line-strong text-ink-soft hover:border-moss-deep hover:text-ink")}
                      >
                        {on && <Check className="-ml-0.5 mr-1 inline size-3.5" />}
                        {o}
                      </button>
                    );
                  })}
                </div>
                {QUESTIONS[qi].note && (
                  <div className="ml-14 mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-sm text-ink-soft">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-moss" /> {QUESTIONS[qi].note}
                  </div>
                )}
                <div className="mt-8 flex justify-between pl-14">
                  <Button variant="ghost" onClick={() => (qi === 0 ? setPhase(0) : setQi(qi - 1))}>
                    <ArrowLeft /> Atrás
                  </Button>
                  <Button disabled={!QUESTIONS[qi].multi && !answers[qi]?.length} onClick={() => (qi < QUESTIONS.length - 1 ? setQi(qi + 1) : setPhase(2))}>
                    {qi < QUESTIONS.length - 1 ? "Siguiente" : "Mapear fuentes"} <ArrowRight />
                  </Button>
                </div>
              </motion.section>
            )}

            {phase === 2 && (
              <motion.section key="p2" className="w-full" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
                <div className="eyebrow">Fase B · Mapeo guiado de fuentes</div>
                <h2 className="mt-2 text-2xl font-semibold text-ink">¿Dónde vive la información de Finanzas?</h2>
                <p className="mt-1 text-sm text-ink-soft">Todo entra en modo solo lectura. Conectar una fuente no significa que todos vean todo. Conexiones simuladas para la demo.</p>
                <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {CONNECTORS.map((c) => (
                      <label key={c.id} className={cn("card flex cursor-pointer items-start gap-3 p-3 transition-colors", conn[c.id] ? "border-moss-deep/60" : "opacity-70")}>
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-line"><c.icon className="size-4 text-moss" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2 text-sm font-medium text-ink">{c.label}</span>
                          <span className="block text-[11px] text-ink-faint">{c.scope}</span>
                          {conn[c.id] && <span className="mt-1 inline-block font-mono text-[10px] uppercase tracking-wider text-moss">Solo lectura</span>}
                        </span>
                        <Switch checked={conn[c.id]} onCheckedChange={(v) => setConn((s) => ({ ...s, [c.id]: v }))} aria-label={`Conectar ${c.label}`} />
                      </label>
                    ))}
                  </div>
                  <div className="space-y-4">
                    <div className="card p-4">
                      <div className="flex items-center gap-3">
                        <AgentAvatar agent="amanita" size={36} />
                        <div>
                          <div className="text-sm font-semibold text-ink">Permisos para {r.label}</div>
                          <div className="text-[11px] text-ink-faint">Definidos por el administrador. Amanita los aplica antes de recuperar datos</div>
                        </div>
                      </div>
                      <ul className="mt-3 grid grid-cols-1 gap-1 text-xs">
                        {RESOURCES.map((res) => {
                          const a = PERMISSIONS[role][res.id];
                          return (
                            <li key={res.id} className="flex items-center justify-between gap-2 rounded-md px-1.5 py-1 odd:bg-canvas/50">
                              <span className="text-ink-soft">{res.label}</span>
                              <span className={cn("font-mono text-[10px] uppercase", a === "full" ? "text-moss" : a === "summary" ? "text-gold" : "text-danger")}>
                                {a === "full" ? "Ver" : a === "summary" ? "Resumen" : "Bloqueado"}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                      <p className="mt-3 flex items-start gap-1.5 text-[11px] text-ink-faint">
                        <Lock className="mt-0.5 size-3 shrink-0 text-gold" /> Solo lectura. Para cambiar un nivel de acceso, el administrador lo ajusta en la matriz de permisos y Amanita lo registra.
                      </p>
                    </div>
                    <div className="card p-4">
                      {scan === 0 ? (
                        <Button className="h-10 w-full" onClick={() => setScan(1)}>
                          <Sparkles /> Leer fuentes ({totalDocs.toLocaleString("en-US")} elementos)
                        </Button>
                      ) : (
                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-2 text-ink-soft">
                              {scan < 100 && <span className="size-1.5 rounded-full bg-signal signal-dot" />}
                              {scan < 100 ? "Reishi está leyendo tus fuentes" : "Lectura completa"}
                            </span>
                            <span className="num font-mono text-ink">{scan} %</span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                            <div className="h-full bg-signal transition-[width]" style={{ width: `${scan}%` }} />
                          </div>
                          <ul className="mt-3 space-y-1.5 text-xs">
                            {[
                              { at: 20, t: "3 documentos rectores: contrato marco, lista de precios v7, presupuesto 2026" },
                              { at: 45, t: "3 hilos con clientes sin respuesta hace más de 5 días" },
                              { at: 70, t: "Posible duplicado: «Hotel Casa Verde» y «Casa Verde Hotel SAS». Se fusionará solo si lo confirmas." },
                              { at: 95, t: "2 versiones en conflicto detectadas" },
                            ].map((f) =>
                              scan >= f.at ? (
                                <motion.li key={f.at} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex gap-2 text-ink-soft">
                                  <Check className="mt-0.5 size-3.5 shrink-0 text-moss" /> {f.t}
                                </motion.li>
                              ) : null,
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-8 flex justify-between">
                  <Button variant="ghost" onClick={() => setPhase(1)}><ArrowLeft /> Atrás</Button>
                  <Button disabled={scan < 100} onClick={() => setPhase(3)}>Ver mi primer día <ArrowRight /></Button>
                </div>
              </motion.section>
            )}

            {phase === 3 && (
              <motion.section key="p3" className="w-full" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
                <div className="flex items-center gap-4">
                  <MyceliumMark className="size-12" color="#5EEAD4" pulse />
                  <div>
                    <div className="eyebrow">Fase C · Primera victoria del día 1</div>
                    <h2 className="mt-1 text-2xl font-semibold text-ink">Buenos días, {r.person.split(" ")[0]}. Esto encontré en tu historial.</h2>
                  </div>
                </div>
                <div className="mt-6 grid gap-3 md:grid-cols-3">
                  {DAY1[role].map((f, i) => (
                    <motion.div
                      key={f.title}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + i * 0.12, duration: 0.5 }}
                      className="card flex flex-col p-4"
                    >
                      <span className="w-fit rounded-full bg-moss-wash px-2 py-0.5 text-[11px] font-medium text-moss">{f.tag}</span>
                      <div className="mt-3 font-medium text-ink">{f.title}</div>
                      <p className="mt-1 flex-1 text-sm text-ink-soft">{f.detail}</p>
                      <div className="mt-4 flex items-center gap-2 text-[11px] text-ink-faint">
                        <ShieldCheck className="size-3.5 text-moss" /> Con fuente verificable
                      </div>
                    </motion.div>
                  ))}
                </div>
                <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2 text-sm text-ink-soft">
                    <Lock className="size-4 text-gold" /> Nada se envía ni se paga sin tu sí. Todo pasa por la Bandeja.
                  </div>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <Button variant="ghost" className="h-10" onClick={() => setPhase(2)}><ArrowLeft /> Atrás</Button>
                    <Button className="h-10 flex-1 sm:flex-none" onClick={finish}>Entrar a mi espacio <ArrowRight /></Button>
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
