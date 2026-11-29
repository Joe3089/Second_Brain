"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BellOff, ChevronDown, Compass, HelpCircle, MessageSquare, Siren, X } from "lucide-react";
import { toast } from "sonner";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { Pill, SourceChip } from "@/components/shared/kit";
import { Button } from "@/components/ui/button";
import { SCREEN_HELP } from "@/lib/agents/help";
import { LEVEL_LABEL, LEVEL_ORDER, detectSignals, groupSignals, type VisibleSignal } from "@/lib/agents/proactive";
import { useStore } from "@/lib/store";
import type { ModuleId, NotifyLevel } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CopilotChat, STATE_LABEL, type AgentState } from "./copilot-chat";
import { GuidedTour } from "./guided-tour";

const LEVEL_TONE: Record<NotifyLevel, "neutral" | "moss" | "gold" | "danger"> = { informativa: "neutral", recomendacion: "moss", advertencia: "gold", critica: "danger" };
const GROUP_LABEL: Record<string, string> = { liquidez: "Liquidez", cartera: "Cartera", presupuesto: "Presupuesto", contradiccion: "Contradicciones", pagos: "Pagos", acuerdos: "Acuerdos" };
const NOTIFIED = "mycelium-notified-v1";

function moduleFromPath(path: string): ModuleId {
  const seg = path.split("/")[1] as ModuleId;
  return seg && seg in SCREEN_HELP ? seg : "dashboard";
}

/** Centro de IA persistente: chat por texto y voz, alertas proactivas y ayuda contextual. No bloquea la navegación. */
export function Copilot() {
  const pathname = usePathname();
  const mod = moduleFromPath(pathname);
  const reduce = useReducedMotion();
  const { can, role, prefs, setPrefs, dismissed, dismissSignal, seenHelp, markHelpSeen, moduleAccess } = useStore();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "alertas">("chat");
  const [state, setState] = useState<AgentState>("disponible");
  const [pending, setPending] = useState<string | null>(null);
  const [tour, setTour] = useState(false);
  const clearPending = () => setPending(null);

  const signals = useMemo(() => detectSignals(can, prefs.topSignal).filter((s) => !dismissed[s.id]), [can, prefs.topSignal, dismissed]);
  const interrupting = signals.filter((s) => LEVEL_ORDER[s.level] >= LEVEL_ORDER[prefs.notifyLevel]);

  // La ayuda de primera visita y el aviso proactivo nunca se muestran a la vez:
  // el aviso espera a que la persona cierre la ayuda o el recorrido.
  const helpPending = !seenHelp[mod] && moduleAccess(mod) !== "none";
  const firstVisit = helpPending && !open && !tour;

  // Intervención proactiva: un solo aviso agrupado por rol y sesión, respetando "no molestar"
  const interruptKey = interrupting.map((s) => s.id).join(",");
  useEffect(() => {
    if (prefs.dnd || !interruptKey || helpPending || tour) return;
    const t = setTimeout(() => {
      let seen: string[] = [];
      try {
        seen = JSON.parse(sessionStorage.getItem(NOTIFIED) ?? "[]");
      } catch {
        /* sin historial */
      }
      const fresh = interrupting.filter((s) => !seen.includes(`${role}:${s.id}`));
      if (!fresh.length) return;
      sessionStorage.setItem(NOTIFIED, JSON.stringify([...seen, ...fresh.map((s) => `${role}:${s.id}`)]));
      const top = fresh[0];
      toast(fresh.length === 1 ? `Reishi detectó: ${top.title}` : `Reishi detectó ${fresh.length} señales`, {
        description: `${LEVEL_LABEL[top.level]}${top.priority ? " · tu prioridad 1" : ""}. ${top.mode === "full" ? top.what : top.summary}`,
        action: { label: "Ver alertas", onClick: () => { setOpen(true); setTab("alertas"); } },
        duration: 8000,
      });
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, prefs.dnd, interruptKey, helpPending, tour]);


  const ask = (q: string) => {
    setOpen(true);
    setTab("chat");
    setPending(q);
  };

  return (
    <>
      {/* Explicación breve la primera vez que se entra a un módulo */}
      <AnimatePresence>
        {firstVisit && (
          <motion.div
            key={mod}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ delay: reduce ? 0 : 0.8 }}
            className="fixed bottom-24 right-4 z-40 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line-strong bg-surface p-3 shadow-2xl shadow-black/50 md:right-6"
          >
            <div className="flex items-start gap-2">
              <AgentAvatar agent="reishi" size={28} />
              <div className="text-sm text-ink-soft">
                Primera vez en <b className="text-ink">{SCREEN_HELP[mod].title}</b>. {SCREEN_HELP[mod].summary.split(".")[0]}.
              </div>
            </div>
            <div className="mt-2 flex gap-2 pl-9">
              <Button size="sm" onClick={() => { markHelpSeen(mod); ask("Explícame esta pantalla"); }}>Explícame</Button>
              <Button size="sm" variant="ghost" onClick={() => markHelpSeen(mod)}>Ahora no</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Botón flotante con estado del agente */}
      <button
        data-tour="copilot"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Copiloto Reishi, ${STATE_LABEL[state]}${interrupting.length ? `, ${interrupting.length} alertas` : ""}`}
        className={cn(
          "fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full border bg-surface py-1.5 pl-1.5 pr-3 shadow-xl shadow-black/40 transition-colors md:bottom-6 md:right-6",
          state === "escuchando" || state === "hablando" ? "border-signal/70" : state === "error" ? "border-danger/60" : "border-line-strong hover:border-moss-deep",
        )}
      >
        <span className="relative">
          <AgentAvatar agent="reishi" size={36} state={state === "procesando" || state === "investigando" ? "thinking" : "ready"} />
          <span className={cn("absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface", state === "disponible" ? "bg-moss" : state === "error" ? "bg-danger" : state === "esperando" ? "bg-gold" : "bg-signal signal-dot")} />
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-xs font-semibold text-ink">Reishi</span>
          <span className="block text-[10px] text-ink-faint">{STATE_LABEL[state]}</span>
        </span>
        {interrupting.length > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[10px] font-semibold text-canvas">{interrupting.length}</span>}
      </button>

      {/* Panel: se mantiene montado para conservar la conversación de la sesión */}
      <motion.section
        role="dialog"
        aria-label="Copiloto Reishi"
        aria-hidden={!open}
        initial={false}
        animate={open ? { opacity: 1, y: 0, pointerEvents: "auto" } : { opacity: 0, y: 16, pointerEvents: "none" }}
        transition={{ duration: reduce ? 0 : 0.2 }}
        className={cn(
          "fixed inset-x-2 bottom-20 z-50 flex h-[min(640px,calc(100vh-7rem))] flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-2xl shadow-black/60 sm:inset-x-auto sm:right-4 sm:w-[420px] md:bottom-24 md:right-6",
          !open && "invisible",
        )}
      >
        <header className="flex items-center gap-2 border-b border-line p-3">
          <AgentAvatar agent="reishi" size={30} />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-ink">Reishi · copiloto financiero</div>
            <div className="flex items-center gap-1.5 text-[11px] text-ink-faint">
              <span className={cn("size-1.5 rounded-full", state === "disponible" ? "bg-moss" : state === "error" ? "bg-danger" : "bg-signal signal-dot")} />
              {STATE_LABEL[state]} · {SCREEN_HELP[mod].title}
            </div>
          </div>
          <button onClick={() => { setOpen(false); setTour(true); }} className="grid size-8 place-items-center rounded-lg text-ink-faint hover:bg-line hover:text-ink" title="Recorrido guiado" aria-label="Recorrido guiado">
            <Compass className="size-4" />
          </button>
          <button onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-lg text-ink-faint hover:bg-line hover:text-ink" aria-label="Minimizar copiloto">
            <ChevronDown className="size-4" />
          </button>
        </header>
        <div className="flex gap-1 border-b border-line px-3 py-1.5 text-xs" role="tablist">
          {([["chat", "Conversación", MessageSquare], ["alertas", `Alertas (${signals.length})`, Siren]] as const).map(([id, label, Icon]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5", tab === id ? "bg-moss-wash text-ink" : "text-ink-faint hover:text-ink")}>
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
          <button onClick={() => ask("Explícame esta pantalla")} className="ml-auto flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-signal hover:bg-signal-wash" title="Explícame esta pantalla">
            <HelpCircle className="size-3.5" /> Explícame
          </button>
        </div>
        <div className={cn("min-h-0 flex-1", tab !== "chat" && "hidden")}>
          <CopilotChat module={mod} onState={setState} pending={pending} clearPending={clearPending} />
        </div>
        {tab === "alertas" && (
          <AlertsPanel
            signals={signals}
            prefs={prefs}
            setPrefs={setPrefs}
            onDismiss={(s) => dismissSignal(s.id, s.title)}
            onAsk={ask}
            onNavigate={() => setOpen(false)}
          />
        )}
      </motion.section>

      {tour && <GuidedTour onClose={() => setTour(false)} />}
    </>
  );
}

function AlertsPanel({
  signals,
  prefs,
  setPrefs,
  onDismiss,
  onAsk,
  onNavigate,
}: {
  signals: VisibleSignal[];
  prefs: { notifyLevel: NotifyLevel; dnd: boolean; topSignal: string };
  setPrefs: (p: Partial<{ notifyLevel: NotifyLevel; dnd: boolean }>) => void;
  onDismiss: (s: VisibleSignal) => void;
  onAsk: (q: string) => void;
  onNavigate: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const groups = groupSignals(signals);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="space-y-2 border-b border-line p-3 text-xs text-ink-soft">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5">
            Interrumpirme desde
            <select value={prefs.notifyLevel} onChange={(e) => setPrefs({ notifyLevel: e.target.value as NotifyLevel })} className="h-7 rounded-md border border-line bg-canvas px-1.5 text-xs text-ink" aria-label="Severidad mínima">
              {(Object.keys(LEVEL_LABEL) as NotifyLevel[]).map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
            </select>
          </label>
          <label className="ml-auto flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" className="accent-[#A8B59A]" checked={prefs.dnd} onChange={(e) => setPrefs({ dnd: e.target.checked })} />
            <BellOff className="size-3.5" /> No molestar
          </label>
        </div>
        <p className="text-[11px] text-ink-faint">
          Detección local simulada: reglas sobre los datos del prototipo, no monitoreo de fuentes reales. Tu prioridad 1: {prefs.topSignal}. Amanita oculta lo que tu rol no puede ver.
        </p>
      </div>
      {signals.length === 0 && <p className="p-6 text-center text-sm text-ink-faint">Sin alertas pendientes para tu rol.</p>}
      {groups.map((g) => (
        <div key={g.group} className="border-b border-line p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">{GROUP_LABEL[g.group]} · {g.items.length}</span>
            <Pill tone={LEVEL_TONE[g.top.level]}>{LEVEL_LABEL[g.top.level]}</Pill>
          </div>
          <ul className="space-y-2">
            {g.items.map((s) => {
              const expanded = openId === s.id;
              return (
                <li key={s.id} className={cn("rounded-xl border p-2.5", s.priority ? "border-signal/40" : "border-line")}>
                  <button onClick={() => setOpenId(expanded ? null : s.id)} aria-expanded={expanded} className="flex w-full items-start gap-2 text-left">
                    <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", s.level === "critica" ? "bg-danger" : s.level === "advertencia" ? "bg-gold" : "bg-moss")} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-ink">{s.title}</span>
                      <span className="block text-[11px] text-ink-faint">{LEVEL_LABEL[s.level]}{s.priority ? " · tu prioridad 1" : ""}{s.mode === "summary" ? " · resumen autorizado" : ""}</span>
                    </span>
                    <ChevronDown className={cn("mt-1 size-3.5 text-ink-faint transition-transform", expanded && "rotate-180")} />
                  </button>
                  {expanded && (
                    <div className="mt-2 space-y-1.5 pl-3.5 text-xs text-ink-soft">
                      {s.mode === "full" ? (
                        <>
                          <p><b className="text-ink">Qué detecté:</b> {s.what}</p>
                          <div className="flex flex-wrap gap-1">{s.evidence.map((e) => <SourceChip key={e.sourceId + e.text} id={e.sourceId} compact />)}</div>
                          <p><b className="text-ink">Impacto:</b> {s.impact}</p>
                          <p><b className="text-ink">Urgencia:</b> {s.urgency}</p>
                          <p><b className="text-ink">Confianza:</b> {s.confidence}</p>
                          <p><b className="text-ink">Falta verificar:</b> {s.missing}</p>
                          <p><b className="text-ink">Recomiendo:</b> {s.recommend}</p>
                        </>
                      ) : (
                        <p>{s.summary}</p>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {s.mode === "full" && (
                          <Link href={s.href} onClick={onNavigate} className="rounded-md border border-line px-2 py-1 hover:border-moss-deep hover:text-ink">Ir al módulo</Link>
                        )}
                        <button onClick={() => onAsk(`${s.title}: ¿qué hago?`)} className="rounded-md border border-line px-2 py-1 hover:border-moss-deep hover:text-ink">Preguntar a Reishi</button>
                        <button onClick={() => onDismiss(s)} className="flex items-center gap-1 rounded-md px-2 py-1 text-ink-faint hover:text-ink"><X className="size-3" /> Marcar revisada</button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
