/**
 * Motor proactivo de Reishi (detección local simulada).
 * Cada señal sale de una regla comprobable sobre los datos simulados del prototipo.
 * No hay monitoreo de fuentes reales en segundo plano.
 */
import {
  AGREEMENTS, BUDGET, CASH_THRESHOLD, CONTRADICTIONS, INVOICES, PAYMENTS, clientById, deviation, projectCash,
} from "@/lib/data/finance";
import type { Access, NotifyLevel, ResourceId } from "@/lib/types";
import { usd } from "@/lib/utils";

export interface Signal {
  id: string;
  /** Agrupa alertas repetidas del mismo tipo */
  group: "liquidez" | "cartera" | "presupuesto" | "contradiccion" | "pagos" | "acuerdos";
  level: NotifyLevel;
  title: string;
  /** Qué detectó */
  what: string;
  evidence: { text: string; sourceId: string }[];
  impact: string;
  urgency: string;
  /** Confianza explicable, sin porcentajes arbitrarios */
  confidence: string;
  missing: string;
  recommend: string;
  href: string;
  requires: ResourceId;
  /** Versión agregada para roles con acceso de solo resumen */
  summary?: string;
  /** Palabras que conectan con la prioridad elegida en el onboarding */
  topic: string;
}

export const LEVEL_ORDER: Record<NotifyLevel, number> = { informativa: 0, recomendacion: 1, advertencia: 2, critica: 3 };
export const LEVEL_LABEL: Record<NotifyLevel, string> = { informativa: "Informativa", recomendacion: "Recomendación", advertencia: "Advertencia", critica: "Crítica" };

/** Reglas evaluadas sobre los datos simulados */
function rules(): Signal[] {
  const out: Signal[] = [];

  // Regla 1: saldo proyectado bajo el umbral
  const breach = projectCash("base").filter((w) => w.balance < CASH_THRESHOLD);
  for (const w of breach) {
    out.push({
      id: `liq-${w.week}`, group: "liquidez", level: "critica", topic: "Caja bajo $10,000",
      title: `Caja bajo el umbral en ${w.week}`,
      what: `El saldo proyectado de ${w.week} es ${usd(w.balance)}, por debajo del umbral de ${usd(CASH_THRESHOLD)}.`,
      evidence: [
        { text: "Proyección de flujo de caja 2026, escenario base", sourceId: "SRC-FLUJO" },
        { text: "Nómina y prima de diciembre en la misma semana", sourceId: "SRC-NOMINA" },
      ],
      impact: `Faltarían ${usd(CASH_THRESHOLD - w.balance)} para mantener el colchón mínimo.`,
      urgency: "Quedan 3 semanas para actuar.",
      confidence: "Alta: la proyección y la nómina vienen de hojas verificadas. Las entradas dependen de cobros aún no recibidos.",
      missing: "Confirmación de fecha de pago de Casa Verde y Café Altura.",
      recommend: "Revisar las tres alternativas de Flujo de caja y elegir una.",
      href: "/caja", requires: "saldo_caja",
      summary: "Hay una semana de diciembre con caja ajustada. Finanzas ya está revisando alternativas.",
    });
  }

  // Regla 2: promesas incumplidas y mora mayor a 15 días
  for (const inv of INVOICES.filter((i) => i.promise?.kept === false)) {
    const c = clientById(inv.clientId);
    out.push({
      id: `prom-${inv.id}`, group: "cartera", level: "advertencia", topic: "Mora mayor a 15 días",
      title: `Promesa incumplida de ${c.name}`,
      what: `${inv.promise!.by} prometió pagar ${inv.id} (${usd(inv.amount)}) el ${Number(inv.promise!.date.slice(8))} nov y el pago no aparece.`,
      evidence: [
        { text: "Promesa de pago por correo", sourceId: inv.promise!.sourceId },
        { text: "Extracto bancario sin el abono", sourceId: "SRC-EXTRACTO-NOV" },
      ],
      impact: `${usd(inv.amount)} con ${inv.daysLate} días de mora.`,
      urgency: "Conviene escribir hoy.",
      confidence: "Alta: correo y extracto verificados coinciden.",
      missing: "Saber si el cliente ya envió el pago por otro medio.",
      recommend: "Revisar el borrador de seguimiento en Cartera y pedir aprobación.",
      href: "/cartera", requires: "cartera_detalle",
      summary: `${c.name} tiene alerta de cartera. Antes de ofrecer condiciones, valida con Finanzas.`,
    });
  }
  const late = INVOICES.filter((i) => i.daysLate > 15 && i.promise?.kept !== false);
  if (late.length) {
    out.push({
      id: "mora-15", group: "cartera", level: "recomendacion", topic: "Mora mayor a 15 días",
      title: `${late.length} factura${late.length > 1 ? "s" : ""} con más de 15 días de mora`,
      what: late.map((i) => `${i.id} (${clientById(i.clientId).name}, ${i.daysLate} días)`).join(", "),
      evidence: late.map((i) => ({ text: `Factura ${i.id}`, sourceId: i.sourceIds[0] })),
      impact: usd(late.reduce((a, i) => a + i.amount, 0)) + " vencidos.",
      urgency: "Esta semana.",
      confidence: "Alta: datos del sistema contable.",
      missing: "Promesas de pago escritas.",
      recommend: "Priorizar estos cobros en el radar de cartera.",
      href: "/cartera", requires: "cartera_detalle",
      summary: "Hay clientes con mora. Consulta a Cobranzas antes de comprometer condiciones.",
    });
  }

  // Regla 3: desviaciones presupuestarias sobre el 10 %
  const over = BUDGET.filter((b) => deviation(b) > 10);
  if (over.length) {
    out.push({
      id: "budget-10", group: "presupuesto", level: "advertencia", topic: "Tarifa fuera de contrato",
      title: `${over.length} líneas de presupuesto sobre el 10 %`,
      what: over.map((b) => `${b.category} +${deviation(b).toFixed(1)} %`).join(", "),
      evidence: over.map((b) => ({ text: b.finding ?? b.category, sourceId: b.sourceIds[b.sourceIds.length - 1] })),
      impact: usd(over.reduce((a, b) => a + (b.actual - b.budget), 0)) + " sobre lo presupuestado.",
      urgency: "Antes del cierre de mes.",
      confidence: "Media: el gasto real está verificado; falta saber si hay adendas firmadas.",
      missing: "Adendas de tarifa de los proveedores.",
      recommend: "Revisar Riesgos y presupuestos y retener pagos con tarifa fuera de contrato.",
      href: "/presupuestos", requires: "presupuesto_operativo",
    });
  }

  // Regla 4: contradicciones entre documentos
  for (const ct of CONTRADICTIONS) {
    out.push({
      id: `ct-${ct.id}`, group: "contradiccion", level: ct.severity === "alta" ? "advertencia" : "recomendacion", topic: "Tarifa fuera de contrato",
      title: ct.title,
      what: `${ct.field}: ${ct.a.value} frente a ${ct.b.value}. ${ct.gap}.`,
      evidence: [
        { text: `Versión A: ${ct.a.value}`, sourceId: ct.a.sourceId },
        { text: `Versión B: ${ct.b.value}`, sourceId: ct.b.sourceId },
      ],
      impact: ct.gap,
      urgency: ct.severity === "alta" ? "Antes de facturar de nuevo." : "Esta semana.",
      confidence: "Alta en la diferencia; Reishi no elige qué versión vale.",
      missing: ct.missing,
      recommend: "Comparar ambas versiones en Fuentes y documentos y pedir la aprobación que falta.",
      href: "/fuentes", requires: ct.id === "CT-3" || ct.id === "CT-4" ? "pagos_proveedores" : "precios_negociados",
      summary: `Hay dos versiones distintas de «${ct.field.toLowerCase()}». Finanzas debe confirmar cuál está aprobada.`,
    });
  }

  // Regla 5: pagos con soportes incompletos o duplicados
  for (const p of PAYMENTS.filter((x) => x.flags.length)) {
    const dup = p.flags.some((f) => f.toLowerCase().includes("duplicado"));
    out.push({
      id: `pay-${p.id}`, group: "pagos", level: dup ? "advertencia" : "recomendacion", topic: dup ? "Factura duplicada" : "Tarifa fuera de contrato",
      title: `${p.supplier}: ${p.flags[0]}`,
      what: `${p.id} por ${usd(p.amount)} vence el ${Number(p.due.slice(8))} dic. ${p.flags.join(". ")}.`,
      evidence: p.sourceIds.map((s) => ({ text: p.concept, sourceId: s })),
      impact: `${usd(p.amount)} en riesgo de pagarse sin soporte.`,
      urgency: `Vence el ${Number(p.due.slice(8))} dic.`,
      confidence: dup ? "Media: mismo concepto y monto, falta confirmar con el proveedor." : "Alta: el soporte no está en las fuentes.",
      missing: p.supports.filter((s) => !s.ok).map((s) => s.label).join(", ") || "Confirmación del proveedor.",
      recommend: "Retener el pago hasta completar soportes. Nunca se paga desde Mycelium.",
      href: "/pagos", requires: "pagos_proveedores",
      summary: `Un pago a ${p.supplier} está detenido por soportes. Revisa si te toca completar algo.`,
    });
  }

  // Regla 6: acuerdos no formalizados
  for (const a of AGREEMENTS.filter((x) => x.status === "no_formalizado")) {
    out.push({
      id: `ag-${a.id}`, group: "acuerdos", level: "recomendacion", topic: "Mora mayor a 15 días",
      title: `${a.client}: ${a.topic}`,
      what: a.conclusion,
      evidence: a.events.map((e) => ({ text: e.text, sourceId: e.sourceId })),
      impact: "Riesgo de operar con una condición que nadie aprobó.",
      urgency: "Antes de la próxima factura.",
      confidence: "Alta: cronología completa con fuentes.",
      missing: "Aprobación formal o rechazo del cambio.",
      recommend: "Responder al cliente con la condición vigente desde Acuerdos y promesas.",
      href: "/acuerdos", requires: "contratos",
    });
  }
  return out;
}

export interface VisibleSignal extends Signal {
  mode: "full" | "summary";
  priority: boolean;
}

/**
 * Señales que el rol puede ver, ya filtradas por Amanita.
 * "none" oculta la señal; "summary" entrega solo la versión agregada.
 */
export function detectSignals(can: (r: ResourceId) => Access, topSignal: string): VisibleSignal[] {
  return rules()
    .flatMap<VisibleSignal>((s) => {
      const a = can(s.requires);
      const alt = s.requires === "cartera_detalle" ? can("alerta_cartera") : "none";
      if (a === "full") return [{ ...s, mode: "full", priority: s.topic === topSignal }];
      if ((a === "summary" || alt !== "none") && s.summary) return [{ ...s, mode: "summary", priority: s.topic === topSignal }];
      return [];
    })
    .sort((x, y) => Number(y.priority) - Number(x.priority) || LEVEL_ORDER[y.level] - LEVEL_ORDER[x.level]);
}

/** Agrupa por tipo para no repetir avisos del mismo problema */
export function groupSignals(list: VisibleSignal[]) {
  const map = new Map<string, VisibleSignal[]>();
  for (const s of list) map.set(s.group, [...(map.get(s.group) ?? []), s]);
  return [...map.entries()].map(([group, items]) => ({ group, items, top: items.reduce((m, s) => (LEVEL_ORDER[s.level] > LEVEL_ORDER[m.level] ? s : m), items[0]) }));
}
