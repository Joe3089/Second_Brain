"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Mic, MicOff, Pause, Play, RotateCcw, Send, ShieldAlert, Square, Volume2, X } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { Pill, SourceChip, VerificationBadge } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { KNOWN_TOPICS, LocalRulesBrain, type ResolvedAnswer } from "@/lib/agents/brain";
import { SCREEN_HELP, suggestedFor } from "@/lib/agents/help";
import { roleById } from "@/lib/data/roles";
import { sourceById } from "@/lib/data/sources";
import { useStore } from "@/lib/store";
import type { ModuleId } from "@/lib/types";
import { cn, fmtDate } from "@/lib/utils";
import { BrowserSpeechToText, BrowserTextToSpeech, STT_ERROR_TEXT } from "@/lib/voice/speech";

export type AgentState = "disponible" | "escuchando" | "procesando" | "investigando" | "esperando" | "hablando" | "error";

export const STATE_LABEL: Record<AgentState, string> = {
  disponible: "Disponible",
  escuchando: "Escuchando",
  procesando: "Procesando",
  investigando: "Investigando fuentes",
  esperando: "Esperando autorización",
  hablando: "Hablando",
  error: "Error",
};

interface Msg {
  id: number;
  from: "user" | "reishi";
  text: string;
  resolved?: ResolvedAnswer;
  explain?: ModuleId;
  note?: "cancelado" | "error";
}

let mid = 0;
const SYNC = "Sincronizado 28 nov 2026 · 8:00 (simulado)";
const noop = () => () => {};

const stt = new BrowserSpeechToText();
const tts = new BrowserTextToSpeech();

/** Texto completo que se lee en voz alta: el mismo contenido que se ve en pantalla */
function spokenText(m: Msg) {
  if (m.explain) {
    const h = SCREEN_HELP[m.explain];
    return [`${h.title}.`, h.summary, `Cuándo usarla: ${h.whenToUse}`, ...h.options.map((o) => `${o.name}: ${o.what} ${o.consequence}`)].join(" ");
  }
  const r = m.resolved;
  if (!r) return m.text;
  if (r.mode === "full") {
    const a = r.answer!;
    return [
      "Hechos verificados.", ...a.findings.map((f) => f.text),
      "Inferencia.", a.headline, ...a.risks.map((x) => `Riesgo: ${x}`),
      "Recomendación.", ...a.actions.map((x) => `${x.label}.`),
      "Datos faltantes.", ...a.missing,
      `Confianza: ${r.confidenceText}`,
      "Nada se ejecuta sin tu aprobación.",
    ].join(" ");
  }
  if (r.mode === "summary") return r.answer!.summaryAnswer ?? "";
  if (r.mode === "denied") return `Amanita bloqueó esta respuesta porque usa ${r.blockedResource?.toLowerCase()}, que tu rol no puede ver. Pide el dato agregado a la dirección financiera.`;
  return "No encontré evidencia en las fuentes autorizadas para responder eso. Prefiero no adivinar. Indícame el cliente, la factura, el proveedor o el periodo exacto.";
}


export function CopilotChat({
  module,
  onState,
  pending,
  clearPending,
}: {
  module: ModuleId;
  onState: (s: AgentState) => void;
  pending: string | null;
  clearPending: () => void;
}) {
  const reduce = useReducedMotion();
  const { can, role, log, propose, proposalByTitle, prefs, setPrefs } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<"idle" | "procesando" | "investigando">("idle");
  const [listening, setListening] = useState(false);
  const [micConsent, setMicConsent] = useState<"unknown" | "asking" | "granted">("unknown");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [confirm, setConfirm] = useState<{ msg: number; action: number } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const sttOk = useSyncExternalStore(noop, () => stt.supported(), () => false);
  const ttsOk = useSyncExternalStore(noop, () => tts.supported(), () => false);
  const person = roleById(role).person;

  // Estado visible del agente
  useEffect(() => {
    onState(listening ? "escuchando" : phase === "procesando" ? "procesando" : phase === "investigando" ? "investigando" : confirm ? "esperando" : speaking !== null ? "hablando" : voiceError ? "error" : "disponible");
  }, [listening, phase, confirm, speaking, voiceError, onState]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [msgs, phase, reduce]);

  // Al desmontar: nada sigue hablando ni escuchando
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      stt.stop();
      tts.cancel();
    },
    [],
  );

  const speak = useCallback(
    (m: Msg) => {
      if (!tts.supported()) return;
      setPaused(false);
      tts.speak(spokenText(m), { rate, volume, onStart: () => setSpeaking(m.id), onEnd: () => setSpeaking((s) => (s === m.id ? null : s)) });
    },
    [rate, volume],
  );

  const stopSpeaking = () => {
    tts.cancel();
    setSpeaking(null);
    setPaused(false);
  };

  const reply = useCallback(
    (m: Omit<Msg, "id" | "from">) => {
      const msg: Msg = { ...m, id: ++mid, from: "reishi" };
      setMsgs((x) => [...x, msg]);
      if (prefs.voiceReplies) speak(msg);
    },
    [prefs.voiceReplies, speak],
  );

  const ask = useCallback(
    (q: string) => {
      const question = q.trim();
      if (!question || phase !== "idle") return;
      tts.cancel();
      setSpeaking(null);
      setInput("");
      setVoiceError(null);
      setMsgs((x) => [...x, { id: ++mid, from: "user", text: question }]);
      log({ actor: person, actorType: "humano", action: "consulta", detail: `Preguntó a Reishi desde el copiloto: «${question}»`, result: "registrado" });

      // "Explícame esta pantalla"
      if (/expl[ií]ca|pantalla|qu[eé] hace (esta|este)|c[oó]mo funciona/i.test(question) && !/caja|descuento|altura|proveedor|cobrar|n[oó]mina/i.test(question)) {
        reply({ text: "", explain: module });
        return;
      }

      setPhase("procesando");
      const t1 = setTimeout(() => setPhase("investigando"), reduce ? 50 : 500);
      const t2 = setTimeout(
        () => {
          const resolved = LocalRulesBrain.resolve(question, can);
          if (resolved.mode === "denied" || resolved.mode === "summary") {
            log({
              actor: "Amanita", actorType: "agente", action: "acceso_denegado",
              detail: resolved.mode === "denied" ? `Bloqueó la respuesta del copiloto: requiere ${resolved.blockedResource?.toLowerCase()}` : `Entregó solo el resumen autorizado: el detalle requiere ${resolved.blockedResource?.toLowerCase()}`,
              resource: resolved.blockedResource, result: "denegado",
            });
          }
          setPhase("idle");
          reply({ text: "", resolved });
        },
        reduce ? 150 : 1500,
      );
      timers.current.push(t1, t2);
    },
    [phase, log, person, reply, module, reduce, can],
  );

  // Preguntas enviadas desde alertas o ayuda
  useEffect(() => {
    if (pending && phase === "idle") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      ask(pending);
      clearPending();
    }
  }, [pending, phase, ask, clearPending]);

  const cancel = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase("idle");
    setMsgs((x) => [...x, { id: ++mid, from: "reishi", text: "Generación cancelada. No se consultó nada más.", note: "cancelado" }]);
  };

  const startListening = (consented = micConsent === "granted") => {
    setVoiceError(null);
    if (!stt.supported()) return setVoiceError(STT_ERROR_TEXT["no-soportado"]);
    if (!consented) return setMicConsent("asking");
    tts.cancel(); // barge-in: si Reishi hablaba, se calla y escucha
    setSpeaking(null);
    setListening(true);
    stt.start({
      onPartial: (t) => setInput(t),
      onFinal: (t) => {
        setInput(t);
        ask(t);
      },
      onEnd: () => setListening(false),
      onError: (e) => {
        setListening(false);
        if (e !== "otro" || !input) setVoiceError(STT_ERROR_TEXT[e]);
      },
    });
  };

  const stopListening = () => {
    stt.stop();
    setListening(false);
  };

  const newConversation = () => {
    timers.current.forEach(clearTimeout);
    stopSpeaking();
    stopListening();
    setPhase("idle");
    setConfirm(null);
    setMsgs([]);
  };

  const suggestions = useMemo(() => suggestedFor(module, role), [module, role]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Controles de voz */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 text-[11px] text-ink-faint">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" className="accent-[#A8B59A]" checked={prefs.voiceReplies} disabled={!ttsOk} onChange={(e) => { setPrefs({ voiceReplies: e.target.checked }); if (!e.target.checked) stopSpeaking(); }} />
          Leer respuestas en voz alta
        </label>
        {ttsOk && (
          <>
            <label className="flex items-center gap-1" title="Velocidad">
              Vel.
              <input type="range" min={0.7} max={1.5} step={0.1} value={rate} onChange={(e) => setRate(+e.target.value)} className="w-14 accent-[#A8B59A]" aria-label="Velocidad de la voz" />
            </label>
            <label className="flex items-center gap-1" title="Volumen">
              <Volume2 className="size-3" />
              <input type="range" min={0} max={1} step={0.1} value={volume} onChange={(e) => setVolume(+e.target.value)} className="w-14 accent-[#A8B59A]" aria-label="Volumen de la voz" />
            </label>
          </>
        )}
        <button onClick={newConversation} className="ml-auto flex items-center gap-1 hover:text-ink" title="Nueva conversación">
          <RotateCcw className="size-3" /> Nueva
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">
        {msgs.length === 0 && (
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <AgentAvatar agent="reishi" size={28} />
              <div className="rounded-2xl rounded-tl-sm border border-line bg-canvas/60 p-3 text-sm text-ink-soft">
                Hola, {person.split(" ")[0]}. Estás en <b className="text-ink">{SCREEN_HELP[module].title}</b>. Pregúntame por texto o por voz, o pídeme que te explique esta pantalla. Solo uso fuentes que tu rol puede ver.
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pl-9">
              <button onClick={() => ask("Explícame esta pantalla")} className="rounded-full border border-signal/40 px-2.5 py-1 text-xs text-signal hover:bg-signal-wash">Explícame esta pantalla</button>
              {suggestions.map((s) => (
                <button key={s} onClick={() => ask(s)} className="rounded-full border border-line-strong px-2.5 py-1 text-left text-xs text-ink-soft hover:border-moss-deep hover:text-ink">{s}</button>
              ))}
            </div>
          </div>
        )}

        {msgs.map((m) =>
          m.from === "user" ? (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-moss-wash px-3 py-2 text-sm text-ink">{m.text}</div>
            </div>
          ) : (
            <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-2">
              <AgentAvatar agent={m.resolved?.mode === "denied" ? "amanita" : "reishi"} size={28} />
              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-line bg-canvas/60 p-3 text-sm text-ink-soft">
                {m.explain ? (
                  <ExplainBlock module={m.explain} onAsk={ask} />
                ) : m.resolved ? (
                  <AnswerBlock
                    r={m.resolved}
                    confirming={confirm?.msg === m.id ? confirm.action : null}
                    onConfirmStart={(i) => setConfirm({ msg: m.id, action: i })}
                    onConfirmCancel={() => setConfirm(null)}
                    onConfirm={(i) => {
                      const a = m.resolved!.answer!;
                      const act = a.actions[i];
                      const mod = act.module as ModuleId;
                      propose({ title: act.approvalTitle, kind: mod === "pagos" ? "pago" : mod === "comercial" ? "condicion_comercial" : mod === "cartera" ? "correo" : "ajuste", agent: "Reishi", responsible: "Martín Salazar", summary: a.headline, sourceIds: a.findings.map((f) => f.sourceId), module: mod });
                      setConfirm(null);
                    }}
                    proposalFor={(t) => proposalByTitle(t)}
                  />
                ) : (
                  <p className={cn(m.note && "text-ink-faint")}>{m.text}</p>
                )}
                {ttsOk && !m.note && (
                  <div className="mt-2 flex items-center gap-1.5 border-t border-line pt-2 text-[11px] text-ink-faint">
                    {speaking === m.id ? (
                      <>
                        <button onClick={() => { if (paused) { tts.resume(); setPaused(false); } else { tts.pause(); setPaused(true); } }} className="flex items-center gap-1 hover:text-ink">
                          {paused ? <Play className="size-3" /> : <Pause className="size-3" />} {paused ? "Reanudar" : "Pausar"}
                        </button>
                        <button onClick={stopSpeaking} className="flex items-center gap-1 hover:text-ink"><Square className="size-3" /> Detener</button>
                      </>
                    ) : (
                      <button onClick={() => speak(m)} className="flex items-center gap-1 hover:text-ink"><Volume2 className="size-3" /> Escuchar</button>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          ),
        )}

        {phase !== "idle" && (
          <div className="flex items-center gap-2 pl-9 text-xs text-ink-faint">
            <span className="size-1.5 rounded-full bg-signal signal-dot" />
            {phase === "procesando" ? "Procesando tu pregunta" : "Investigando fuentes autorizadas"}
            <button onClick={cancel} className="ml-2 flex items-center gap-1 rounded-md border border-line px-1.5 py-0.5 hover:text-ink"><X className="size-3" /> Cancelar</button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Consentimiento del micrófono: nunca se activa en silencio */}
      {micConsent === "asking" && (
        <div className="mx-3 mb-2 rounded-xl border border-gold/40 bg-gold-wash/40 p-3 text-xs text-ink">
          <div className="font-medium">¿Activar el micrófono?</div>
          <p className="mt-1 text-ink-soft">Reishi solo escucha mientras el indicador esté encendido y se detiene al terminar la frase o cuando pulses detener. El navegador te pedirá permiso. El audio lo procesa el servicio de dictado de tu navegador.</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" onClick={() => { setMicConsent("granted"); startListening(true); }}>Permitir y hablar</Button>
            <Button size="sm" variant="ghost" onClick={() => setMicConsent("unknown")}>Ahora no</Button>
          </div>
        </div>
      )}
      {voiceError && (
        <div className="mx-3 mb-2 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-wash/40 p-2.5 text-xs text-ink">
          <MicOff className="mt-0.5 size-3.5 shrink-0 text-danger" /> <span className="flex-1">{voiceError}</span>
          <button onClick={() => setVoiceError(null)} aria-label="Cerrar aviso"><X className="size-3.5" /></button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex items-center gap-2 border-t border-line p-3"
      >
        <button
          type="button"
          onClick={() => (listening ? stopListening() : startListening())}
          aria-pressed={listening}
          aria-label={listening ? "Detener escucha" : "Hablar con Reishi"}
          title={sttOk ? (listening ? "Detener escucha" : "Pulsa para hablar") : "Dictado no disponible en este navegador"}
          className={cn(
            "relative grid size-9 shrink-0 place-items-center rounded-xl border transition-colors",
            listening ? "border-signal bg-signal-wash text-signal" : sttOk ? "border-line-strong text-ink-soft hover:text-ink" : "border-line text-ink-faint",
          )}
        >
          {listening ? <Square className="size-3.5" /> : sttOk ? <Mic className="size-4" /> : <MicOff className="size-4" />}
          {listening && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-signal signal-dot" />}
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={listening ? "Escuchando…" : "Escribe tu pregunta"}
          aria-label="Pregunta para Reishi"
          className="h-9 min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-moss-deep"
        />
        <Button type="submit" size="icon" disabled={!input.trim() || phase !== "idle"} aria-label="Enviar">
          <Send />
        </Button>
      </form>
      <div className="px-3 pb-2 text-[10px] text-ink-faint">{LocalRulesBrain.label}. Voz: {sttOk || ttsOk ? "APIs del navegador" : "no disponible en este navegador"}.</div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-2.5">
      <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-faint">{label}</div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function AnswerBlock({
  r,
  confirming,
  onConfirmStart,
  onConfirmCancel,
  onConfirm,
  proposalFor,
}: {
  r: ResolvedAnswer;
  confirming: number | null;
  onConfirmStart: (i: number) => void;
  onConfirmCancel: () => void;
  onConfirm: (i: number) => void;
  proposalFor: (title: string) => { id: string; status: string } | undefined;
}) {
  if (r.mode === "unknown")
    return (
      <div>
        <p className="text-ink">No encontré evidencia en las fuentes autorizadas para responder eso. Prefiero no adivinar.</p>
        <Section label="Datos faltantes">Indícame el cliente, la factura, el proveedor o el periodo exacto.</Section>
        <Section label="Puedo responder con evidencia sobre">
          <ul className="list-disc space-y-0.5 pl-4 text-xs">{KNOWN_TOPICS.slice(0, 5).map((t) => <li key={t}>{t}</li>)}</ul>
        </Section>
      </div>
    );
  if (r.mode === "denied")
    return (
      <div>
        <p className="flex items-start gap-1.5 text-ink"><ShieldAlert className="mt-0.5 size-4 shrink-0 text-gold" /> Amanita bloqueó esta respuesta.</p>
        <p className="mt-1">Usa <b className="text-ink">{r.blockedResource?.toLowerCase()}</b>, que tu rol no puede ver. El bloqueo ocurre antes de recuperar datos, así que Reishi tampoco los leyó. Quedó registrado en la auditoría.</p>
        <Section label="Alternativa">Pide el dato agregado a la dirección financiera o pregunta por algo dentro de tu alcance.</Section>
      </div>
    );
  const a = r.answer!;
  if (r.mode === "summary")
    return (
      <div>
        <p className="text-ink">{a.summaryAnswer}</p>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-faint"><ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-gold" /> Resumen autorizado. El detalle usa {r.blockedResource?.toLowerCase()} y Amanita lo reserva a Finanzas.</p>
      </div>
    );
  return (
    <div>
      <Section label="Hechos verificados">
        <ul className="space-y-1.5">
          {a.findings.map((f) => {
            const s = sourceById(f.sourceId);
            return (
              <li key={f.text} className="text-[13px] text-ink">
                {f.text}
                {s && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-ink-faint">
                    <SourceChip id={f.sourceId} compact /> {fmtDate(s.date)} · {s.owner} <VerificationBadge v={s.verification} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-1 text-[10px] text-ink-faint">{SYNC}</div>
      </Section>
      <Section label="Inferencias">
        <p>{a.headline}</p>
        {a.risks.map((x) => <p key={x} className="mt-1 text-xs">Riesgo: {x}</p>)}
      </Section>
      <Section label="Recomendación">
        <ul className="list-disc pl-4 text-xs">{a.actions.map((x) => <li key={x.label}>{x.label}</li>)}</ul>
      </Section>
      <Section label="Datos faltantes">
        <ul className="list-disc pl-4 text-xs">{a.missing.map((x) => <li key={x}>{x}</li>)}</ul>
      </Section>
      <Section label="Confianza"><p className="text-xs">{r.confidenceText}</p></Section>
      <Section label="Siguiente acción">
        <div className="space-y-1.5">
          {a.actions.map((x, i) => {
            const p = proposalFor(x.approvalTitle);
            if (p)
              return (
                <Link key={x.label} href={`/aprobaciones?id=${p.id}`} className="block text-xs font-medium text-moss hover:underline">
                  {x.approvalTitle} · en la Bandeja →
                </Link>
              );
            if (confirming === i)
              return (
                <div key={x.label} className="rounded-xl border border-gold/40 bg-gold-wash/30 p-2.5 text-xs text-ink">
                  <div className="font-medium">Confirmar: {x.approvalTitle}</div>
                  <dl className="mt-1.5 space-y-1 text-ink-soft">
                    <div><dt className="inline text-ink-faint">Consecuencia: </dt><dd className="inline">se crea una propuesta pendiente en la Bandeja de aprobaciones. No se envía, paga ni modifica nada fuera del prototipo.</dd></div>
                    <div><dt className="inline text-ink-faint">Responsable de aprobar: </dt><dd className="inline">Martín Salazar, dirección financiera</dd></div>
                    <div><dt className="inline text-ink-faint">Evidencia: </dt><dd className="inline">{a.findings.length} fuentes citadas arriba</dd></div>
                  </dl>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => onConfirm(i)}>Confirmar</Button>
                    <Button size="sm" variant="ghost" onClick={onConfirmCancel}>Cancelar</Button>
                  </div>
                </div>
              );
            return (
              <button key={x.label} onClick={() => onConfirmStart(i)} className="block rounded-lg border border-line px-2.5 py-1.5 text-left text-xs text-ink-soft hover:border-moss-deep hover:text-ink">
                Preparar: {x.label}
              </button>
            );
          })}
          <Pill tone="neutral" className="mt-1">Nada se ejecuta sin tu sí</Pill>
        </div>
      </Section>
    </div>
  );
}

function ExplainBlock({ module, onAsk }: { module: ModuleId; onAsk: (q: string) => void }) {
  const { role, moduleAccess } = useStore();
  const h = SCREEN_HELP[module];
  const access = moduleAccess(module);
  return (
    <div>
      <div className="font-medium text-ink">{h.title}</div>
      <p className="mt-1">{h.summary}</p>
      <p className="mt-1 text-xs">Cuándo usarla: {h.whenToUse}</p>
      {access === "summary" && <p className="mt-1 text-xs text-gold">Con tu rol ves una versión resumida de esta pantalla.</p>}
      <div className="mt-2 space-y-2">
        {h.options.map((o) => (
          <div key={o.name} className="rounded-lg border border-line p-2 text-xs">
            <div className="font-medium text-ink">{o.name}</div>
            <div>{o.what}</div>
            <div className="mt-0.5 text-ink-faint">Datos: {o.data} · Consecuencia: {o.consequence} · Permiso: {o.permission}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {suggestedFor(module, role).map((q) => (
          <button key={q} onClick={() => onAsk(q)} className="rounded-full border border-line-strong px-2 py-0.5 text-[11px] hover:border-moss-deep hover:text-ink">{q}</button>
        ))}
      </div>
    </div>
  );
}
