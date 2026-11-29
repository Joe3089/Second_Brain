"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { buttonVariants } from "@/components/ui/button";
import { DENIAL_REASONS, roleById } from "@/lib/data/roles";
import { useStore } from "@/lib/store";
import type { ModuleId } from "@/lib/types";
import { MODULE_LABEL } from "@/components/shell/nav";

/** Envuelve un módulo: si el rol no tiene acceso, Amanita explica y registra el intento. */
export function AccessGate({ module, children }: { module: ModuleId; children: React.ReactNode }) {
  const { moduleAccess, role, log } = useStore();
  const access = moduleAccess(module);
  const logged = useRef<string | null>(null);

  useEffect(() => {
    if (access !== "none" || logged.current === role + module) return;
    logged.current = role + module;
    log({ actor: roleById(role).person, actorType: "humano", action: "acceso_denegado", detail: `Intentó abrir ${MODULE_LABEL[module]}`, resource: MODULE_LABEL[module], result: "denegado" });
  }, [access, role, module, log]);

  if (access !== "none") return <>{children}</>;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mt-10 max-w-xl">
      <div className="card p-6 md:p-8">
        <div className="flex items-center gap-4">
          <AgentAvatar agent="amanita" size={64} />
          <div>
            <div className="eyebrow">Amanita · acceso denegado</div>
            <h1 className="mt-1 text-xl font-semibold text-ink">{MODULE_LABEL[module]} no está disponible para {roleById(role).label}</h1>
          </div>
        </div>
        <p className="mt-5 text-sm leading-relaxed text-ink-soft">{DENIAL_REASONS[module] ?? "Este módulo contiene información restringida para tu rol."}</p>
        <ul className="mt-4 space-y-2 text-sm text-ink-soft">
          <li className="flex gap-2"><Lock className="mt-0.5 size-4 text-gold" /> Los permisos se aplican antes de recuperar datos: Reishi tampoco lo leerá por ti.</li>
          <li className="flex gap-2"><Lock className="mt-0.5 size-4 text-gold" /> El intento quedó registrado en la auditoría con fecha y rol.</li>
        </ul>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/dashboard" className={buttonVariants()}>Volver al dashboard</Link>
          <Link href="/amanita" className={buttonVariants({ variant: "outline" })}>Ver mis permisos</Link>
        </div>
      </div>
    </motion.div>
  );
}
