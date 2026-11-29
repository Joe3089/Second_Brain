"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { Button } from "@/components/ui/button";

const STEPS = [
  { target: "nav", title: "Módulos", text: "Aquí están los casos de uso. Solo ves los módulos que el administrador habilitó para tu rol." },
  { target: "search", title: "Buscar o preguntar", text: "Ctrl K abre la búsqueda. Puedes saltar a un módulo o hacerle una pregunta a Reishi." },
  { target: "notifications", title: "Notificaciones", text: "Lo que espera tu sí en la Bandeja de aprobaciones y la actividad reciente de Amanita. Cada aviso te lleva a la propuesta." },
  { target: "role", title: "Rol simulado", text: "Cambia de rol para ver cómo Amanita recalcula permisos. Es una simulación y queda registrada." },
  { target: "main", title: "Contenido del módulo", text: "Cifras con fuente, filtros y acciones. Las acciones crean propuestas; nada se ejecuta solo." },
  { target: "copilot", title: "Copiloto Reishi", text: "Pregunta por texto o voz, pide que te explique la pantalla y revisa las alertas proactivas." },
];

/** Recorrido guiado que resalta controles reales del shell. Se puede saltar en cualquier paso. */
export function GuidedTour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];

  useEffect(() => {
    const el = [...document.querySelectorAll<HTMLElement>(`[data-tour="${step.target}"]`)].find((e) => e.offsetParent !== null);
    if (!el) return;
    el.setAttribute("data-tour-active", "true");
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return () => el.removeAttribute("data-tour-active");
  }, [step.target]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div role="dialog" aria-label="Recorrido guiado" className="fixed bottom-4 left-1/2 z-[60] w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-signal/50 bg-surface p-4 shadow-2xl shadow-black/60">
      <div className="flex items-start gap-3">
        <AgentAvatar agent="reishi" size={32} />
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">Paso {i + 1} de {STEPS.length}</div>
          <div className="mt-0.5 text-sm font-semibold text-ink">{step.title}</div>
          <p className="mt-1 text-sm text-ink-soft">{step.text}</p>
        </div>
        <button onClick={onClose} aria-label="Saltar recorrido" className="text-ink-faint hover:text-ink"><X className="size-4" /></button>
      </div>
      <div className="mt-3 flex justify-between">
        <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}><ArrowLeft /> Anterior</Button>
        {i < STEPS.length - 1 ? (
          <Button size="sm" onClick={() => setI(i + 1)}>Siguiente <ArrowRight /></Button>
        ) : (
          <Button size="sm" onClick={onClose}>Terminar</Button>
        )}
      </div>
    </div>
  );
}
