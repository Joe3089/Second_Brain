"use client";

import { motion } from "motion/react";
import {
  AlertTriangle, CalendarDays, CheckCircle2, CircleDashed, FileSpreadsheet, FileText, Landmark, Lock, Mail,
  MessageCircle, Receipt, ScrollText, ShoppingCart, type LucideIcon,
} from "lucide-react";
import { sourceById } from "@/lib/data/sources";
import { useStore } from "@/lib/store";
import type { Risk, SourceType, Verification } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from "./animated-number";
import { EASE } from "./motion";

export const SOURCE_ICON: Record<SourceType, LucideIcon> = {
  factura: Receipt,
  hoja: FileSpreadsheet,
  contrato: ScrollText,
  correo: Mail,
  acta: FileText,
  orden: ShoppingCart,
  reunion: CalendarDays,
  whatsapp: MessageCircle,
  extracto: Landmark,
};

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <div className="eyebrow mb-2">{eyebrow}</div>
        <h1 className="text-2xl font-semibold text-ink md:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-ink-soft">{description}</p>}
      </motion.div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SimulatedTag({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-faint", className)}>
      Datos simulados
    </span>
  );
}

const RISK_STYLE: Record<Risk, string> = {
  bajo: "bg-moss-wash text-moss",
  medio: "bg-gold-wash text-gold",
  alto: "bg-danger-wash text-danger",
};

export function RiskBadge({ risk }: { risk: Risk }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium", RISK_STYLE[risk])}>
      <span className="size-1.5 rounded-full bg-current" />
      Riesgo {risk}
    </span>
  );
}

export function Pill({ tone = "neutral", children, className }: { tone?: "neutral" | "moss" | "gold" | "danger" | "signal"; children: React.ReactNode; className?: string }) {
  const t = {
    neutral: "bg-line text-ink-soft",
    moss: "bg-moss-wash text-moss",
    gold: "bg-gold-wash text-gold",
    danger: "bg-danger-wash text-danger",
    signal: "bg-signal-wash text-signal",
  }[tone];
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", t, className)}>{children}</span>;
}

const VERIF: Record<Verification, { label: string; tone: "moss" | "gold" | "danger"; icon: LucideIcon }> = {
  verificado: { label: "Verificado", tone: "moss", icon: CheckCircle2 },
  parcial: { label: "Parcial", tone: "gold", icon: CircleDashed },
  inconsistente: { label: "Inconsistente", tone: "danger", icon: AlertTriangle },
  sin_aprobacion: { label: "Sin aprobación", tone: "gold", icon: AlertTriangle },
};

export function VerificationBadge({ v }: { v: Verification }) {
  const s = VERIF[v];
  const Icon = s.icon;
  return (
    <Pill tone={s.tone}>
      <Icon className="size-3" />
      {s.label}
    </Pill>
  );
}

/** Chip clicable que abre el detalle de la fuente simulada */
export function SourceChip({ id, compact = false }: { id: string; compact?: boolean }) {
  const { openSource, can } = useStore();
  const s = sourceById(id);
  if (!s) return null;
  const Icon = SOURCE_ICON[s.type];
  const locked = s.restricted && can(s.restricted) === "none";
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openSource(id);
      }}
      className={cn(
        "group inline-flex max-w-full items-center gap-1.5 rounded-md border border-line bg-canvas/60 px-2 py-1 text-left text-xs text-ink-soft transition-colors hover:border-moss-deep hover:text-ink focus-visible:outline-2 focus-visible:outline-moss",
        compact && "py-0.5",
      )}
      title={s.name}
    >
      {locked ? <Lock className="size-3 shrink-0 text-gold" /> : <Icon className="size-3 shrink-0 text-moss" />}
      <span className="truncate">{locked ? "Fuente restringida" : s.name}</span>
    </button>
  );
}

export function Sources({ ids, className }: { ids: string[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {ids.map((id) => (
        <SourceChip key={id} id={id} />
      ))}
    </div>
  );
}

export function Kpi({
  label,
  value,
  kind = "usd",
  delta,
  deltaGood,
  hint,
  icon: Icon,
  tone = "neutral",
  sourceId,
  locked,
  action,
}: {
  label: string;
  value: number;
  kind?: "usd" | "int" | "pct";
  delta?: string;
  deltaGood?: boolean;
  hint?: string;
  icon: LucideIcon;
  tone?: "neutral" | "gold" | "danger";
  sourceId?: string;
  locked?: boolean;
  /** Acción opcional bajo el valor, por ejemplo ver el detalle */
  action?: React.ReactNode;
}) {
  return (
    <div className="card card-hover relative h-full overflow-hidden p-4">
      <div className="flex items-start justify-between">
        <div className="text-xs font-medium text-ink-soft">{label}</div>
        <span
          className={cn(
            "grid size-8 place-items-center rounded-lg",
            tone === "danger" ? "bg-danger-wash text-danger" : tone === "gold" ? "bg-gold-wash text-gold" : "bg-moss-wash text-moss",
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      {locked ? (
        <div className="mt-3 flex items-center gap-2 text-sm text-ink-faint">
          <Lock className="size-4 text-gold" /> Restringido para tu rol
        </div>
      ) : (
        <div className="mt-2 font-heading text-[26px] font-semibold text-ink">
          <AnimatedNumber value={value} kind={kind} />
        </div>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
        {delta && !locked && <span className={deltaGood ? "text-moss" : "text-danger"}>{delta}</span>}
        {hint && !locked && <span className="text-ink-faint">{hint}</span>}
      </div>
      {sourceId && !locked && (
        <div className="mt-3">
          <SourceChip id={sourceId} compact />
        </div>
      )}
      {action && !locked && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold text-ink">{children}</h2>
      {aside}
    </div>
  );
}
