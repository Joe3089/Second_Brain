"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { CalendarDays, FileSpreadsheet, FileText, HardDrive, Landmark, Mail, MessageCircle, Receipt, ScrollText, ShoppingCart, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const ECO_NODES: { id: string; label: string; icon: LucideIcon; count: number }[] = [
  { id: "Gmail", label: "Gmail", icon: Mail, count: 1240 },
  { id: "Google Drive", label: "Drive", icon: HardDrive, count: 386 },
  { id: "Hojas de cálculo", label: "Hojas", icon: FileSpreadsheet, count: 24 },
  { id: "Sistema contable", label: "Facturas", icon: Receipt, count: 2150 },
  { id: "Contratos", label: "Contratos", icon: ScrollText, count: 41 },
  { id: "Órdenes", label: "Órdenes", icon: ShoppingCart, count: 132 },
  { id: "Google Calendar", label: "Reuniones", icon: CalendarDays, count: 96 },
  { id: "Actas", label: "Actas", icon: FileText, count: 58 },
  { id: "WhatsApp", label: "WhatsApp", icon: MessageCircle, count: 512 },
  { id: "Extractos", label: "Bancos", icon: Landmark, count: 12 },
];

/** Mapa simulado de conexiones. Las integraciones son representaciones para la demo. */
export function Ecosystem({ active = [], busy = false, className }: { active?: string[]; busy?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const W = 360;
  const H = 300;
  const cx = W / 2;
  const cy = H / 2;
  const R = 118;
  const isOn = (id: string) =>
    active.includes(id) ||
    (id === "Contratos" && active.includes("Google Drive")) ||
    (id === "Actas" && active.includes("Google Drive")) ||
    (id === "Órdenes" && active.includes("Google Drive")) ||
    (id === "Extractos" && active.includes("Sistema contable"));

  return (
    <div className={cn("relative mx-auto aspect-[6/5] w-full max-w-[420px]", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#26241F" strokeDasharray="2 6" />
        {ECO_NODES.map((n, i) => {
          const a = (i / ECO_NODES.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(a) * R;
          const y = cy + Math.sin(a) * R * 0.92;
          const on = isOn(n.id);
          return (
            <g key={n.id}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke={on ? "#5EEAD4" : "#3E3B34"} strokeWidth={on ? 1.5 : 1} className={on && busy && !reduce ? "flow-line" : undefined} opacity={on ? 0.9 : 0.6} />
              {on && busy && !reduce && (
                <motion.circle r={2.5} fill="#5EEAD4" initial={{ cx: x, cy: y, opacity: 0 }} animate={{ cx: [x, cx], cy: [y, cy], opacity: [0, 1, 0] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.15, ease: "easeIn" }} />
              )}
            </g>
          );
        })}
      </svg>
      {ECO_NODES.map((n, i) => {
        const a = (i / ECO_NODES.length) * Math.PI * 2 - Math.PI / 2;
        const left = ((cx + Math.cos(a) * R) / W) * 100;
        const top = ((cy + Math.sin(a) * R * 0.92) / H) * 100;
        const on = isOn(n.id);
        const Icon = n.icon;
        return (
          <div key={n.id} className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${left}%`, top: `${top}%` }}>
            <div className={cn("mx-auto grid size-9 place-items-center rounded-xl border bg-surface transition-all duration-300", on ? "border-signal/70 shadow-[0_0_18px_rgba(94,234,212,0.25)]" : "border-line-strong")}>
              <Icon className={cn("size-4 transition-colors", on ? "text-signal" : "text-ink-faint")} />
            </div>
            <div className={cn("mt-1 whitespace-nowrap rounded bg-surface px-1 text-[10px] transition-colors", on ? "text-ink" : "text-ink-faint")}>{n.label}</div>
          </div>
        );
      })}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <motion.div
          animate={busy && !reduce ? { scale: [1, 1.05, 1] } : { scale: 1 }}
          transition={{ duration: 1.6, repeat: busy ? Infinity : 0 }}
          className={cn("relative size-[76px] overflow-hidden rounded-full ring-2 transition-shadow", busy ? "ring-signal/70 shadow-[0_0_40px_rgba(94,234,212,0.25)]" : "ring-line-strong")}
        >
          <Image src="/brand/mycelium-reishi.jpg" alt="Reishi" fill sizes="76px" className="object-cover object-[50%_25%]" />
        </motion.div>
      </div>
    </div>
  );
}
