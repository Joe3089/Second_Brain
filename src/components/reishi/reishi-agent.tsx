"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { AlertTriangle, ArrowUp, Check, CircleHelp, Lightbulb, Loader2, Lock, SearchX, ShieldCheck } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { PageHeader, SimulatedTag, SourceChip } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { RESOURCES, roleById } from "@/lib/data/roles";
import { REISHI_ANSWERS, STAGES, SUGGESTED, matchAnswer, type ReishiAnswer } from "@/lib/data/reishi";
import { useStore } from "@/lib/store";
import type { ModuleId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Ecosystem } from "./ecosystem";

type Mode = "full" | "summary" | "denied" | "unknown";
interface Turn {
  id: number;
  question: string;
  answer: ReishiAnswer | null;
  mode: Mode;
  stage: number; // 0..STAGES.length-1 ; final = done
}

let tid = 0;

export function ReishiAgent() {
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const { can, role, log, propose } = useStore();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [proposed, setProposed] = useState<Record<string, boolean>>({});
  const endRef = useRef<HTMLDivElement>(null);
  const asked = useRef<string | null>(null);

  const running = turns.find((t) => t.stage < STAGES.length - 1);
  const current = turns[turns.length - 1];

  const ask = useCallback(
    (q: string) => {
      const question = q.trim();
      if (!question) return;
      const answer = matchAnswer(question);
      let mode: Mode = "unknown";
      if (answer) {
        const access = answer.requires ? can(answer.requires) : "full";
        mode = access === "full" ? "full" : access === "summary" || answer.summaryAnswer ? (answer.summaryAnswer ? "summary" : "denied") : "denied";
        if (access === "none" && answer.summaryAnswer) mode = "summary";
      }
      const person = roleById(role).person;
      log({ actor: person, actorType: "humano", action: "consulta", detail: `Preguntó a Reishi: «${question}»`, result: "registrado" });
      if (mode === "denied" || mode === "summary") {
        log({
          actor: "Amanita", actorType: "agente", action: "acceso_denegado",
          detail: mode === "denied" ? `Bloqueó la respuesta de Reishi: requiere ${RESOURCES.find((r) => r.id === answer?.requires)?.label.toLowerCase()}` : `Entregó solo el resumen autorizado de la respuesta de Reishi`,
          resource: RESOURCES.find((r) => r.id === answer?.requires)?.label, result: "denegado",
        });
      }
      setTurns((t) => [...t, { id: ++tid, question, answer, mode, stage: reduce ? STAGES.length - 1 : 0 }]);
      setInput("");
    },
    [can, role, log, reduce],
  );

  // Pregunta desde ?q=
  useEffect(() => {
    const q = params.get("q");
    if (q && asked.current !== q) {
      asked.current = q;
      ask(q);
    }
  }, [params, ask]);

  // Avance de etapas
  useEffect(() => {
    if (!running) return;
    const delay = running.stage === 0 ? 500 : 750;
    const t = setTimeout(() => setTurns((ts) => ts.map((x) => (x.id === running.id ? { ...x, stage: x.stage + 1 } : x))), delay);
    return () => clearTimeout(t);
  }, [running]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [turns, reduce]);

  const busy = !!running && running.stage >= 1 && running.stage <= 3;
  const activeConnectors = current?.answer && current.mode !== "denied" ? current.answer.connectors : [];

  return (
    <div>
      <PageHeader
        eyebrow="La colonia · Finanzas"
        title="Reishi investiga por ti"
        description="Pregunta como a un colega. Reishi cruza correos, hojas, contratos, facturas y actas, te dice de dónde sacó cada dato y te avisa cuando algo no está."
        actions={<SimulatedTag />}
      />
      <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
        {/* Panel del agente */}
        <aside className="card h-fit p-5 xl:sticky xl:top-20">
          <div className="flex items-center gap-3">
            <AgentAvatar agent="reishi" size={56} state={running ? "thinking" : "ready"} />
            <div>
              <div className="font-heading text-lg font-semibold text-ink">Reishi</div>
              <div className="text-xs text-ink-faint">Finanzas. Watches the books.</div>
              <div className={cn("mt-1 inline-flex items-center gap-1.5 text-xs", running ? "text-signal" : "text-moss")}>
                <span className={cn("size-1.5 rounded-full", running ? "bg-signal signal-dot" : "bg-moss")} />
                {running ? STAGES[running.stage] : "Disponible"}
              </div>
            </div>
          </div>
          <Ecosystem className="mt-4" active={activeConnectors} busy={busy} />
          <p className="mt-2 text-center text-[11px] text-ink-faint">Conexiones simuladas en modo solo lectura</p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              { k: "4,600+", v: "elementos leídos" },
              { k: "≥ 95 %", v: "con fuente" },
              { k: "0", v: "envíos sin sí" },
            ].map((s) => (
              <div key={s.v} className="rounded-xl border border-line p-2">
                <div className="num font-heading text-base font-semibold text-ink">{s.k}</div>
                <div className="text-[10px] text-ink-faint">{s.v}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-canvas/50 p-3 text-xs text-ink-soft">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-moss" />
            <span>Amanita revisa cada consulta antes de que Reishi lea la fuente. Rol actual: <b className="text-ink">{roleById(role).label}</b>.</span>
          </div>
        </aside>

        {/* Conversación */}
        <section className="card flex min-h-[640px] flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto p-4 md:p-6">
            {turns.length === 0 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-xl pt-6 text-center">
                <AgentAvatar agent="reishi" size={72} className="mx-auto" />
                <h2 className="mt-4 text-xl font-semibold text-ink">¿Qué quieres entender hoy?</h2>
                <p className="mt-1 text-sm text-ink-soft">Prueba una de estas preguntas o escribe la tuya. Si no lo sé, te lo digo.</p>
                <div className="mt-5 grid gap-2 text-left sm:grid-cols-2">
                  {SUGGESTED.map((s) => (
                    <button key={s} onClick={() => ask(s)} className="rounded-xl border border-line p-3 text-sm text-ink-soft transition-colors hover:border-moss-deep hover:bg-moss-wash/30 hover:text-ink">
                      {s}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {turns.map((t) => (
              <div key={t.id} className="space-y-4">
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-moss-wash px-4 py-2.5 text-sm text-ink">
                  {t.question}
                </motion.div>
                <div className="flex gap-3">
                  <AgentAvatar agent="reishi" size={32} state={t.stage < STAGES.length - 1 ? "thinking" : "ready"} className="mt-1" />
                  <div className="min-w-0 flex-1">
                    {t.stage < STAGES.length - 1 ? <Progress turn={t} /> : <Answer turn={t} proposed={proposed} onPropose={(title, module) => {
                      propose({ title, kind: module === "pagos" ? "pago" : module === "comercial" ? "condicion_comercial" : module === "presupuestos" ? "ajuste" : "correo", agent: "Reishi", responsible: roleById(role).person, summary: `Propuesto desde la consulta: «${t.question}»`, sourceIds: t.answer?.findings.map((f) => f.sourceId) ?? [], module: module as ModuleId });
                      setProposed((p) => ({ ...p, [t.id + title]: true }));
                    }} onAsk={ask} />}
                  </div>
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!running) ask(input);
            }}
            className="border-t border-line p-3 md:p-4"
          >
            {turns.length > 0 && (
              <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
                {REISHI_ANSWERS.map((a) => (
                  <button key={a.id} type="button" disabled={!!running} onClick={() => ask(a.question)} className="shrink-0 rounded-full border border-line px-2.5 py-1 text-[11px] text-ink-faint transition-colors hover:border-line-strong hover:text-ink disabled:opacity-40">
                    {a.question}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2 rounded-xl border border-line-strong bg-canvas px-3 focus-within:border-moss-deep">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Escríbele a Reishi…"
                aria-label="Pregunta para Reishi"
                className="h-12 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
              />
              <Button type="submit" size="icon" disabled={!input.trim() || !!running} aria-label="Enviar pregunta">
                {running ? <Loader2 className="animate-spin" /> : <ArrowUp />}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

function Progress({ turn }: { turn: Turn }) {
  const pct = Math.round((turn.stage / (STAGES.length - 1)) * 100);
  const scanned = turn.answer ? Math.round((turn.answer.sourcesScanned * turn.stage) / (STAGES.length - 1)) : turn.stage * 2;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-line bg-canvas/50 p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-signal">{STAGES[turn.stage]}</span>
        <span className="num font-mono text-ink-faint">{scanned} fuentes · {pct} %</span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
        <motion.div className="h-full bg-signal" animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
      </div>
      <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
        {STAGES.slice(0, -1).map((s, i) => (
          <li key={s} className={cn("flex items-center gap-2 text-xs transition-colors", i < turn.stage ? "text-ink-soft" : i === turn.stage ? "text-ink" : "text-ink-faint/60")}>
            {i < turn.stage ? <Check className="size-3.5 text-moss" /> : i === turn.stage ? <Loader2 className="size-3.5 animate-spin text-signal" /> : <span className="size-3.5 rounded-full border border-line-strong" />}
            {s}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

function Answer({ turn, proposed, onPropose, onAsk }: { turn: Turn; proposed: Record<string, boolean>; onPropose: (title: string, module: string) => void; onAsk: (q: string) => void }) {
  const a = turn.answer;
  if (turn.mode === "unknown" || !a) {
    return (
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-ink"><SearchX className="size-4 text-gold" /> No encontré esa información en las fuentes conectadas</div>
        <p className="mt-1.5 text-sm text-ink-soft">Prefiero decírtelo antes que inventar una respuesta. Puedo ayudarte con preguntas sobre caja, cartera, proveedores, acuerdos con clientes o descuentos.</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SUGGESTED.slice(0, 3).map((s) => (
            <button key={s} onClick={() => onAsk(s)} className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-soft hover:border-moss-deep hover:text-ink">{s}</button>
          ))}
        </div>
      </motion.div>
    );
  }
  if (turn.mode === "denied") {
    return (
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-gold/30 bg-gold-wash/30 p-4">
        <div className="flex items-center gap-3">
          <AgentAvatar agent="amanita" size={36} />
          <div>
            <div className="text-sm font-semibold text-ink">Amanita detuvo esta respuesta</div>
            <div className="text-xs text-ink-soft">Requiere acceso a {RESOURCES.find((r) => r.id === a.requires)?.label.toLowerCase()}, que tu rol no tiene.</div>
          </div>
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-ink-faint"><Lock className="size-3.5 text-gold" /> Reishi no leyó la fuente. El intento quedó registrado en la auditoría.</p>
      </motion.div>
    );
  }
  if (turn.mode === "summary") {
    return (
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-line bg-surface p-4">
        <div className="eyebrow mb-1">Resumen autorizado para tu rol</div>
        <p className="text-sm text-ink">{a.summaryAnswer}</p>
        <p className="mt-3 flex items-center gap-2 text-xs text-ink-faint"><ShieldCheck className="size-3.5 text-moss" /> Amanita ocultó montos, márgenes y documentos restringidos.</p>
      </motion.div>
    );
  }
  return (
    <motion.div initial="h" animate="s" variants={{ h: {}, s: { transition: { staggerChildren: 0.08 } } }} className="space-y-3">
      <motion.div variants={{ h: { opacity: 0, y: 6 }, s: { opacity: 1, y: 0 } }} className="rounded-2xl border border-line-strong bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-signal"><Check className="size-3.5" /> Respuesta lista · {a.sourcesScanned} fuentes revisadas</span>
          <Confidence value={a.confidence} />
        </div>
        <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink">{a.headline}</p>
      </motion.div>

      <motion.div variants={{ h: { opacity: 0, y: 6 }, s: { opacity: 1, y: 0 } }} className="rounded-2xl border border-line bg-surface p-4">
        <div className="eyebrow mb-2">Hallazgos con evidencia</div>
        <ul className="space-y-2.5">
          {a.findings.map((f) => (
            <li key={f.text} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
              <span className="flex gap-2 text-sm text-ink-soft"><span className="mt-2 size-1 shrink-0 rounded-full bg-moss" />{f.text}</span>
              <SourceChip id={f.sourceId} compact />
            </li>
          ))}
        </ul>
      </motion.div>

      <div className="grid gap-3 md:grid-cols-2">
        <motion.div variants={{ h: { opacity: 0, y: 6 }, s: { opacity: 1, y: 0 } }} className="rounded-2xl border border-line bg-surface p-4">
          <div className="eyebrow mb-2 !text-danger">Riesgos</div>
          <ul className="space-y-1.5 text-sm text-ink-soft">
            {a.risks.map((r) => <li key={r} className="flex gap-2"><AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-danger" />{r}</li>)}
          </ul>
        </motion.div>
        <motion.div variants={{ h: { opacity: 0, y: 6 }, s: { opacity: 1, y: 0 } }} className="rounded-2xl border border-line bg-surface p-4">
          <div className="eyebrow mb-2 !text-gold">Datos faltantes</div>
          {a.missing.length ? (
            <ul className="space-y-1.5 text-sm text-ink-soft">
              {a.missing.map((m) => <li key={m} className="flex gap-2"><CircleHelp className="mt-0.5 size-3.5 shrink-0 text-gold" />{m}</li>)}
            </ul>
          ) : (
            <p className="text-sm text-ink-faint">No faltan datos para esta respuesta.</p>
          )}
        </motion.div>
      </div>

      {a.actions.length > 0 && (
        <motion.div variants={{ h: { opacity: 0, y: 6 }, s: { opacity: 1, y: 0 } }} className="rounded-2xl border border-moss-deep/50 bg-moss-wash/30 p-4">
          <div className="eyebrow mb-2 flex items-center gap-1.5"><Lightbulb className="size-3.5" /> Acciones sugeridas · requieren tu aprobación</div>
          <div className="flex flex-wrap gap-2">
            {a.actions.map((ac) => {
              const done = proposed[turn.id + ac.approvalTitle];
              return (
                <Button key={ac.label} variant={done ? "outline" : "default"} disabled={done} onClick={() => onPropose(ac.approvalTitle, ac.module)}>
                  {done ? <><Check /> En la bandeja</> : ac.label}
                </Button>
              );
            })}
          </div>
        </motion.div>
      )}

    </motion.div>
  );
}

function Confidence({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-2 text-xs text-ink-faint">
      Confianza
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-line">
        <motion.span className="block h-full bg-moss" initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.8 }} />
      </span>
      <span className="num font-mono text-ink">{value} %</span>
    </span>
  );
}
