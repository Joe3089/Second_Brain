import {
  BadgePercent, CalendarCheck, ChartLine, FileStack, HandCoins, Inbox, LayoutDashboard, MessagesSquare, Receipt,
  Scale, ShieldCheck, Sparkles, Users, type LucideIcon,
} from "lucide-react";
import type { ModuleId } from "@/lib/types";

export interface NavItem {
  id: ModuleId;
  href: string;
  label: string;
  icon: LucideIcon;
  caseNo?: number;
}

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "General",
    items: [
      { id: "dashboard", href: "/dashboard", label: "Dashboard financiero", icon: LayoutDashboard },
      { id: "reishi", href: "/reishi", label: "Reishi", icon: Sparkles },
    ],
  },
  {
    group: "Casos de uso",
    items: [
      { id: "cartera", href: "/cartera", label: "Cartera y cobranzas", icon: HandCoins, caseNo: 1 },
      { id: "caja", href: "/caja", label: "Flujo de caja", icon: ChartLine, caseNo: 2 },
      { id: "presupuestos", href: "/presupuestos", label: "Riesgos y presupuestos", icon: Scale, caseNo: 3 },
      { id: "comercial", href: "/comercial", label: "Evaluación comercial", icon: BadgePercent, caseNo: 4 },
      { id: "comites", href: "/comites", label: "Comités financieros", icon: Users, caseNo: 5 },
      { id: "pagos", href: "/pagos", label: "Pagos y compromisos", icon: Receipt, caseNo: 8 },
      { id: "acuerdos", href: "/acuerdos", label: "Acuerdos y promesas", icon: MessagesSquare, caseNo: 9 },
      { id: "cierre", href: "/cierre", label: "Cierre semanal", icon: CalendarCheck, caseNo: 10 },
    ],
  },
  {
    group: "Control",
    items: [
      { id: "aprobaciones", href: "/aprobaciones", label: "Bandeja de aprobaciones", icon: Inbox },
      { id: "fuentes", href: "/fuentes", label: "Fuentes y documentos", icon: FileStack, caseNo: 7 },
      { id: "amanita", href: "/amanita", label: "Auditoría de Amanita", icon: ShieldCheck, caseNo: 6 },
    ],
  },
];

export const ALL_NAV = NAV.flatMap((g) => g.items);

export const MODULE_LABEL = Object.fromEntries(ALL_NAV.map((n) => [n.id, n.label])) as Record<ModuleId, string>;
