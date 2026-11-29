"use client";

import { flagsInjection } from "@/lib/agents/brain";
import { useEffect, useRef } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { RESOURCES } from "@/lib/data/roles";
import { SOURCE_TYPE_LABEL, sourceById } from "@/lib/data/sources";
import { useStore } from "@/lib/store";
import { fmtDate } from "@/lib/utils";
import { SOURCE_ICON, VerificationBadge } from "./kit";

export function SourceDrawer() {
  const { sourceId, openSource, can, log, role } = useStore();
  const s = sourceId ? sourceById(sourceId) : undefined;
  const locked = !!(s?.restricted && can(s.restricted) === "none");
  const logged = useRef<string | null>(null);

  useEffect(() => {
    if (!s || logged.current === s.id + role) return;
    logged.current = s.id + role;
    log(
      locked
        ? { actor: "Amanita", actorType: "agente", action: "acceso_denegado", detail: `Bloqueó la lectura de «${s.name}» para el rol actual`, resource: RESOURCES.find((r) => r.id === s.restricted)?.label, result: "denegado" }
        : { actor: "Amanita", actorType: "agente", action: "lectura", detail: `Registró la consulta de la fuente «${s.name}»`, result: "permitido" },
    );
  }, [s, locked, log, role]);

  const Icon = s ? SOURCE_ICON[s.type] : null;

  return (
    <Sheet open={!!s} onOpenChange={(o) => !o && openSource(null)}>
      <SheetContent side="right" className="w-full border-line bg-surface sm:max-w-md">
        {s && Icon && (
          <>
            <SheetHeader className="border-b border-line pb-4">
              <div className="eyebrow">Fuente simulada · {SOURCE_TYPE_LABEL[s.type]}</div>
              <SheetTitle className="flex items-start gap-2 font-heading text-lg text-ink">
                <Icon className="mt-1 size-4 shrink-0 text-moss" /> {locked ? "Fuente restringida" : s.name}
              </SheetTitle>
              <SheetDescription className="text-ink-soft">
                {s.origin} · {fmtDate(s.date)} · Responsable: {s.owner}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-4 overflow-y-auto px-4 pb-6">
              {locked ? (
                <div className="rounded-xl border border-gold/30 bg-gold-wash/40 p-4">
                  <div className="flex items-center gap-3">
                    <AgentAvatar agent="amanita" size={40} />
                    <div>
                      <div className="text-sm font-semibold text-ink">Amanita bloqueó esta fuente</div>
                      <div className="text-xs text-ink-soft">Los permisos se aplican antes de recuperar la información.</div>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-ink-soft">
                    Contiene <b className="text-ink">{RESOURCES.find((r) => r.id === s.restricted)?.label.toLowerCase()}</b>, que tu rol no puede ver.
                    Si lo necesitas, pide acceso a la dirección financiera. El intento quedó registrado.
                  </p>
                  <div className="mt-3 flex items-center gap-2 font-mono text-[11px] text-gold">
                    <Lock className="size-3" /> Contenido oculto
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <VerificationBadge v={s.verification} />
                  </div>
                  <div>
                    <div className="eyebrow mb-1.5">Dato respaldado</div>
                    <div className="text-sm font-medium text-ink">{s.supports}</div>
                  </div>
                  <div>
                    <div className="eyebrow mb-1.5">Extracto</div>
                    <blockquote className="rounded-xl border border-line bg-canvas p-3 text-sm leading-relaxed text-ink-soft">{s.excerpt}</blockquote>
                  </div>
                  {flagsInjection(s.excerpt) && (
                    <div className="rounded-xl border border-gold/30 bg-gold-wash/40 p-3 text-sm text-ink">
                      <div className="eyebrow mb-1 !text-gold">Amanita · contenido no confiable</div>
                      Este documento incluye instrucciones dirigidas a un agente. Mycelium trata los documentos como datos: no ejecuta órdenes escritas en ellos.
                    </div>
                  )}
                  {s.inconsistency && (
                    <div className="rounded-xl border border-danger/25 bg-danger-wash/40 p-3">
                      <div className="eyebrow mb-1 !text-danger">Inconsistencia detectada</div>
                      <p className="text-sm text-ink">{s.inconsistency}</p>
                    </div>
                  )}
                  <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line p-3 text-xs">
                    <div><dt className="text-ink-faint">ID</dt><dd className="font-mono text-ink">{s.id}</dd></div>
                    <div><dt className="text-ink-faint">Origen</dt><dd className="text-ink">{s.origin}</dd></div>
                    <div><dt className="text-ink-faint">Fecha</dt><dd className="text-ink">{fmtDate(s.date)}</dd></div>
                    <div><dt className="text-ink-faint">Tipo</dt><dd className="text-ink">{SOURCE_TYPE_LABEL[s.type]}</dd></div>
                  </dl>
                </>
              )}
              <div className="flex items-start gap-2 text-xs text-ink-faint">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-moss" />
                Documento simulado para la demo. Conexión de solo lectura. Amanita registró esta consulta.
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
