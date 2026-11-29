import type { Client, Invoice, Payment } from "@/lib/types";

/** Fecha de referencia de la demo */
export const DEMO_TODAY = "2026-11-28";
export const COMPANY = "Andina Alimentos";

export const CLIENTS: Client[] = [
  { id: "casa-verde", name: "Hotel Casa Verde", contact: "Paula Ríos", contactRole: "Compras", segment: "Hotel", terms: 30, monthlyVolume: 4100, marginPct: 26, paymentScore: 58 },
  { id: "cafe-altura", name: "Café Altura", contact: "Martín Rey", contactRole: "Gerente", segment: "Cafetería · 3 sedes", terms: 30, monthlyVolume: 3700, marginPct: 21, paymentScore: 49 },
  { id: "brasa", name: "Restaurante Brasa", contact: "Camila Ortega", contactRole: "Chef", segment: "Restaurante", terms: 30, monthlyVolume: 1900, marginPct: 31, paymentScore: 66 },
  { id: "el-sol", name: "Mercado El Sol", contact: "Andrés Gil", contactRole: "Compras", segment: "Mercado", terms: 30, monthlyVolume: 3100, marginPct: 18, paymentScore: 88 },
  { id: "trigo-fino", name: "Panadería Trigo Fino", contact: "Jorge Mesa", contactRole: "Dueño", segment: "Panadería", terms: 30, monthlyVolume: 1000, marginPct: 24, paymentScore: 91 },
  { id: "la-ceiba", name: "Hostal La Ceiba", contact: "Rosa Díaz", contactRole: "Administradora", segment: "Hostal", terms: 30, monthlyVolume: 850, marginPct: 29, paymentScore: 77 },
];

export const clientById = (id: string) => CLIENTS.find((c) => c.id === id)!;

export const INVOICES: Invoice[] = [
  {
    id: "FAC-1042", clientId: "casa-verde", amount: 2400, issued: "2026-10-05", due: "2026-11-04",
    status: "vencida", daysLate: 24, risk: "alto",
    promise: { date: "2026-11-25", by: "Paula Ríos", kept: false, sourceId: "SRC-MAIL-PAULA" },
    sourceIds: ["SRC-FAC-1042", "SRC-MAIL-PAULA"],
    note: "Promesa del 25 nov incumplida. Tiene otra factura abierta (FAC-1066) y pide descuento.",
  },
  {
    id: "FAC-1047", clientId: "cafe-altura", amount: 1850, issued: "2026-10-11", due: "2026-11-10",
    status: "vencida", daysLate: 18, risk: "alto",
    sourceIds: ["SRC-FAC-1047", "SRC-WA-ALTURA-1022", "SRC-CONTRATO-ALTURA"],
    note: "El cliente asume 45 días de plazo. El contrato marco dice 30 y no hay aprobación del cambio.",
  },
  {
    id: "FAC-1051", clientId: "brasa", amount: 1200, issued: "2026-10-16", due: "2026-11-15",
    status: "vencida", daysLate: 13, risk: "medio",
    promise: { date: "2026-12-02", by: "Camila Ortega", kept: null, sourceId: "SRC-WA-BRASA" },
    sourceIds: ["SRC-FAC-1051", "SRC-WA-BRASA"],
    note: "Promesa por WhatsApp para el 2 dic, sin confirmación escrita.",
  },
  {
    id: "FAC-1055", clientId: "la-ceiba", amount: 850, issued: "2026-10-21", due: "2026-11-20",
    status: "vencida", daysLate: 8, risk: "bajo",
    sourceIds: ["SRC-FAC-1055"],
    note: "Buen historial. Primer retraso del año.",
  },
  {
    id: "FAC-1060", clientId: "el-sol", amount: 3100, issued: "2026-11-05", due: "2026-12-05",
    status: "por_vencer", daysLate: 0, risk: "bajo", sourceIds: ["SRC-FAC-1060"],
    note: "Paga puntual los días 3 a 5 de cada mes.",
  },
  {
    id: "FAC-1063", clientId: "trigo-fino", amount: 980, issued: "2026-11-08", due: "2026-12-08",
    status: "por_vencer", daysLate: 0, risk: "bajo", sourceIds: ["SRC-FAC-1063"],
    note: "Cliente al día.",
  },
  {
    id: "FAC-1066", clientId: "casa-verde", amount: 1700, issued: "2026-11-12", due: "2026-12-12",
    status: "por_vencer", daysLate: 0, risk: "medio", sourceIds: ["SRC-FAC-1066"],
    note: "Mismo cliente con FAC-1042 vencida.",
  },
];

export const overdueTotal = INVOICES.filter((i) => i.status === "vencida").reduce((a, i) => a + i.amount, 0); // 6,300
export const portfolioTotal = INVOICES.reduce((a, i) => a + i.amount, 0); // 12,080

export const PAYMENTS: Payment[] = [
  {
    id: "PAG-301", supplier: "Tostadora Los Andes", concept: "Café verde 300 kg", amount: 2100, due: "2026-12-02",
    invoiceRef: "TLA-9921", orderRef: "OC-778", contractRef: "Contrato suministro 2026", budgetLine: "Café verde",
    supports: [{ label: "Factura", ok: true }, { label: "Orden de compra", ok: true }, { label: "Acta de recepción", ok: true }, { label: "Contrato", ok: true }],
    flags: [], sourceIds: ["SRC-OC-778"], responsible: "Martín Salazar",
  },
  {
    id: "PAG-302", supplier: "Molinos del Valle", concept: "Harina panadera 50 bultos", amount: 1450, due: "2026-12-03",
    invoiceRef: "MV-3310", orderRef: "OC-781", contractRef: "Contrato suministro 2026", budgetLine: "Harinas",
    supports: [{ label: "Factura", ok: true }, { label: "Orden de compra", ok: true }, { label: "Acta de recepción", ok: false }, { label: "Contrato", ok: true }],
    flags: ["Falta acta de recepción firmada"], sourceIds: ["SRC-OC-781"], responsible: "Diego Ramírez",
  },
  {
    id: "PAG-303", supplier: "Transportes Ruta Norte", concept: "Fletes semana 46", amount: 750, due: "2026-12-01",
    invoiceRef: "T-554-B", orderRef: "OS-212", contractRef: "Tarifa fletes 2026", budgetLine: "Transporte",
    supports: [{ label: "Factura", ok: true }, { label: "Orden de servicio", ok: true }, { label: "Guías de despacho", ok: true }],
    flags: ["Posible duplicado de T-554 (mismo concepto y monto)"], sourceIds: ["SRC-FAC-RN-554", "SRC-TARIFA-RN"], responsible: "Diego Ramírez",
  },
  {
    id: "PAG-304", supplier: "Empaques Sierra", concept: "Bolsa kraft 1 kg x 1,000", amount: 500, due: "2026-12-04",
    invoiceRef: "ES-0871", orderRef: "OC-784", contractRef: "Contrato Empaques Sierra 2026", budgetLine: "Empaques",
    supports: [{ label: "Factura", ok: true }, { label: "Orden de compra", ok: true }, { label: "Adenda de tarifa", ok: false }],
    flags: ["Tarifa $0.50 vs $0.42 contratada", "Fuera de presupuesto de empaques"], sourceIds: ["SRC-TARIFA-SIERRA", "SRC-CONTRATO-SIERRA"], responsible: "Diego Ramírez",
  },
];

export const pendingPaymentsTotal = PAYMENTS.reduce((a, p) => a + p.amount, 0); // 4,800

/* ---------- Caja ---------- */
export const CASH_NOW = 14650;
export const CASH_THRESHOLD = 10000;

export const CASH_HISTORY = [
  { week: "S45", label: "3-7 nov", inflow: 15200, outflow: 13900, balance: 11650 },
  { week: "S46", label: "10-14 nov", inflow: 14100, outflow: 13300, balance: 12450 },
  { week: "S47", label: "17-21 nov", inflow: 16900, outflow: 15100, balance: 14250 },
  { week: "S48", label: "24-28 nov", inflow: 18500, outflow: 14200, balance: 14650 },
];

/** Proyección base. Los escenarios ajustan entradas en el componente. */
export const CASH_PROJECTION = [
  { week: "S49", label: "1-5 dic", inflow: 9200, outflow: 12800, commitments: ["Pagos a proveedores $4,800", "Nómina 5 dic $6,200"], expected: ["Mercado El Sol $3,100", "Restaurante Brasa $1,200 (promesa)"] },
  { week: "S50", label: "8-12 dic", inflow: 11400, outflow: 8900, commitments: ["Café verde OC-790 $5,600"], expected: ["Trigo Fino $980", "Casa Verde FAC-1066 $1,700"] },
  { week: "S51", label: "15-19 dic", inflow: 7800, outflow: 12600, commitments: ["Nómina 19 dic $6,200", "Prima de diciembre $2,900"], expected: ["Ventas de temporada"] },
  { week: "S52", label: "22-26 dic", inflow: 12300, outflow: 9400, commitments: ["Arriendo bodega $2,300"], expected: ["Pedidos de fin de año"] },
];

export type Scenario = "base" | "optimista" | "pesimista";
export const SCENARIOS: Record<Scenario, { label: string; description: string; adjust: (inflow: number, i: number) => number }> = {
  base: { label: "Base", description: "Cobros según historial y promesas vigentes", adjust: (v) => v },
  optimista: { label: "Cobro de vencidas", description: "Se recupera la cartera vencida ($6,300) en S49", adjust: (v, i) => (i === 0 ? v + 6300 : v) },
  pesimista: { label: "Retraso de clientes", description: "Casa Verde y Café Altura no pagan; ventas -10 %", adjust: (v, i) => Math.round(v * 0.9) - (i === 1 ? 1700 : 0) },
};

export function projectCash(scenario: Scenario) {
  let bal = CASH_NOW;
  return CASH_PROJECTION.map((w, i) => {
    const inflow = SCENARIOS[scenario].adjust(w.inflow, i);
    bal = bal + inflow - w.outflow;
    return { ...w, inflow, balance: bal };
  });
}

/* ---------- Presupuesto ---------- */
export interface BudgetLine {
  category: string;
  kind: "materia_prima" | "operativo" | "comercial";
  supplier: string;
  budget: number;
  actual: number;
  sourceIds: string[];
  finding?: string;
}

export const BUDGET: BudgetLine[] = [
  { category: "Café verde", kind: "materia_prima", supplier: "Tostadora Los Andes", budget: 24000, actual: 25900, sourceIds: ["SRC-PRESUPUESTO", "SRC-OC-778"], finding: "Mayor volumen por pedidos de temporada. Dentro de lo previsto en el comité." },
  { category: "Harinas", kind: "materia_prima", supplier: "Molinos del Valle", budget: 12000, actual: 11400, sourceIds: ["SRC-PRESUPUESTO", "SRC-OC-781"] },
  { category: "Transporte", kind: "operativo", supplier: "Transportes Ruta Norte", budget: 4500, actual: 5350, sourceIds: ["SRC-PRESUPUESTO", "SRC-TARIFA-RN", "SRC-FAC-RN-554"], finding: "Tarifa +12 % aceptada sin Finanzas y posible factura duplicada de $750." },
  { category: "Empaques", kind: "operativo", supplier: "Empaques Sierra", budget: 2800, actual: 3360, sourceIds: ["SRC-PRESUPUESTO", "SRC-TARIFA-SIERRA", "SRC-CONTRATO-SIERRA"], finding: "Cobran $0.50 por unidad; el contrato fija $0.42 hasta mar 2027 sin adenda." },
  { category: "Mantenimiento", kind: "operativo", supplier: "Varios", budget: 1500, actual: 1180, sourceIds: ["SRC-PRESUPUESTO"] },
  { category: "Marketing", kind: "comercial", supplier: "Varios", budget: 1200, actual: 950, sourceIds: ["SRC-PRESUPUESTO"] },
];

export const deviation = (b: BudgetLine) => ((b.actual - b.budget) / b.budget) * 100;

/* ---------- Cierre semanal ---------- */
export const WEEK_CLOSE = {
  current: { label: "Semana 48 · 24-28 nov", inflow: 18500, outflow: 14200, overdue: 6300, pendingPayments: 4800 },
  previous: { label: "Semana 47 · 17-21 nov", inflow: 16900, outflow: 15100, overdue: 5200, pendingPayments: 3900 },
};

/* ---------- Ingresos vs egresos mensual (dashboard) ---------- */
export const MONTHLY = [
  { month: "Jun", inflow: 61200, outflow: 57800 },
  { month: "Jul", inflow: 64800, outflow: 60100 },
  { month: "Ago", inflow: 63100, outflow: 61900 },
  { month: "Sep", inflow: 66900, outflow: 62300 },
  { month: "Oct", inflow: 68400, outflow: 64700 },
  { month: "Nov", inflow: 64700, outflow: 56500 },
];

/* ---------- Contradicciones ---------- */
export interface Contradiction {
  id: string;
  title: string;
  field: string;
  a: { sourceId: string; value: string };
  b: { sourceId: string; value: string };
  gap: string;
  severity: "alta" | "media";
  missing: string;
}

export const CONTRADICTIONS: Contradiction[] = [
  { id: "CT-1", title: "Precio de café de origen para Café Altura", field: "Precio por kilo", a: { sourceId: "SRC-PROP-ALTURA-V3", value: "$12.50" }, b: { sourceId: "SRC-LISTA-V7", value: "$14.00" }, gap: "Diferencia 12 %", severity: "alta", missing: "Sin aprobación formal identificada. Campo «Aprobado por» vacío." },
  { id: "CT-2", title: "Plazo de pago de Café Altura", field: "Plazo", a: { sourceId: "SRC-WA-ALTURA-1022", value: "45 días (conversación)" }, b: { sourceId: "SRC-CONTRATO-ALTURA", value: "30 días (cláusula 5.1)" }, gap: "15 días de diferencia", severity: "alta", missing: "El acta del 28 oct no aprueba el cambio." },
  { id: "CT-3", title: "Tarifa de Empaques Sierra", field: "Precio unitario", a: { sourceId: "SRC-TARIFA-SIERRA", value: "$0.50" }, b: { sourceId: "SRC-CONTRATO-SIERRA", value: "$0.42" }, gap: "Diferencia 19 %", severity: "media", missing: "Falta adenda firmada por ambas partes." },
  { id: "CT-4", title: "Facturas de fletes Ruta Norte", field: "Factura", a: { sourceId: "SRC-FAC-RN-554", value: "T-554 · $750 · 14 nov" }, b: { sourceId: "SRC-FAC-RN-554", value: "T-554-B · $750 · 19 nov" }, gap: "Mismo concepto y monto", severity: "media", missing: "No hay segunda orden de servicio que justifique el cobro." },
];

/* ---------- Acuerdos ---------- */
export interface AgreementEvent {
  date: string;
  kind: "propuesta" | "conversacion" | "acuerdo" | "sin_aprobacion" | "promesa" | "incumplimiento";
  who: string;
  text: string;
  sourceId: string;
}

export const AGREEMENTS: { id: string; client: string; topic: string; conclusion: string; status: "vigente" | "no_formalizado" | "incumplido" | "abierto"; events: AgreementEvent[] }[] = [
  {
    id: "AC-ALTURA", client: "Café Altura", topic: "Plazo de pago 30 vs 45 días",
    conclusion: "La condición vigente es 30 días según el contrato marco. El plazo de 45 días se conversó pero nunca se aprobó.",
    status: "no_formalizado",
    events: [
      { date: "2026-02-03", kind: "acuerdo", who: "Laura Gómez y Martín Rey", text: "Contrato marco firmado con plazo de 30 días (cláusula 5.1).", sourceId: "SRC-CONTRATO-ALTURA" },
      { date: "2026-10-15", kind: "propuesta", who: "Sofía Lozano", text: "Propone por correo mantener 30 días y precio de $12.50 por kilo.", sourceId: "SRC-MAIL-ALTURA-1015" },
      { date: "2026-10-22", kind: "conversacion", who: "Martín Rey y Sofía Lozano", text: "Por WhatsApp el cliente pide 45 días. Sofía responde que lo revisa con Finanzas.", sourceId: "SRC-WA-ALTURA-1022" },
      { date: "2026-10-28", kind: "sin_aprobacion", who: "Comité comercial", text: "El acta registra la solicitud. No hay aprobación formal del cambio de plazo.", sourceId: "SRC-ACTA-1028" },
    ],
  },
  {
    id: "AC-CASAVERDE", client: "Hotel Casa Verde", topic: "Promesa de pago FAC-1042",
    conclusion: "Paula Ríos prometió pagar el 25 nov por correo. El pago no aparece en el extracto. Promesa incumplida.",
    status: "incumplido",
    events: [
      { date: "2026-11-04", kind: "incumplimiento", who: "Sistema contable", text: "Vence FAC-1042 por $2,400.", sourceId: "SRC-FAC-1042" },
      { date: "2026-11-18", kind: "promesa", who: "Paula Ríos", text: "Confirma por correo el pago para el 25 nov.", sourceId: "SRC-MAIL-PAULA" },
      { date: "2026-11-24", kind: "conversacion", who: "Paula Ríos y Sofía Lozano", text: "En llamada pide 15 % de descuento para 2027 (min 12:40).", sourceId: "SRC-REUNION-CASAVERDE" },
      { date: "2026-11-28", kind: "incumplimiento", who: "Extracto bancario", text: "No se registra el pago prometido.", sourceId: "SRC-EXTRACTO-NOV" },
    ],
  },
  {
    id: "AC-BRASA", client: "Restaurante Brasa", topic: "Promesa de pago FAC-1051",
    conclusion: "Compromiso de pago para el 2 dic por WhatsApp. Es una conversación, no un acuerdo formal. Conviene confirmarlo por escrito.",
    status: "abierto",
    events: [
      { date: "2026-11-15", kind: "incumplimiento", who: "Sistema contable", text: "Vence FAC-1051 por $1,200.", sourceId: "SRC-FAC-1051" },
      { date: "2026-11-21", kind: "promesa", who: "Camila Ortega", text: "Promete pagar el 2 dic por WhatsApp.", sourceId: "SRC-WA-BRASA" },
    ],
  },
];

/* ---------- Comité ---------- */
export const COMMITTEE = {
  title: "Comité financiero semanal",
  date: "2026-12-01",
  time: "9:00",
  attendees: ["Laura Gómez", "Martín Salazar", "Lucía Paredes", "Andrea Mora"],
  calendarSource: "SRC-CAL-COMITE",
  agenda: [
    { id: "ag1", title: "Cartera vencida y promesas incumplidas", owner: "Andrea Mora", minutes: 15, sourceIds: ["SRC-FAC-1042", "SRC-MAIL-PAULA", "SRC-WA-BRASA"], decision: true },
    { id: "ag2", title: "Caja: semana 51 bajo el umbral de $10,000", owner: "Lucía Paredes", minutes: 15, sourceIds: ["SRC-FLUJO", "SRC-NOMINA"], decision: true },
    { id: "ag3", title: "Desviaciones de transporte y empaques", owner: "Martín Salazar", minutes: 10, sourceIds: ["SRC-TARIFA-RN", "SRC-TARIFA-SIERRA", "SRC-CONTRATO-SIERRA"], decision: true },
    { id: "ag4", title: "Solicitud de descuento de Hotel Casa Verde", owner: "Sofía Lozano (invitada)", minutes: 10, sourceIds: ["SRC-MAIL-DESCUENTO", "SRC-REUNION-CASAVERDE"], decision: true },
    { id: "ag5", title: "Precio no aprobado a Café Altura", owner: "Martín Salazar", minutes: 10, sourceIds: ["SRC-PROP-ALTURA-V3", "SRC-LISTA-V7"], decision: false },
  ],
  previousDecisions: [
    { text: "Priorizar cobro de Casa Verde", status: "en curso", sourceId: "SRC-ACTA-COMITE-1124" },
    { text: "No ampliar plazos sin análisis de cartera", status: "cumplida", sourceId: "SRC-ACTA-COMITE-1124" },
    { text: "Revisar tarifa de Ruta Norte", status: "pendiente", sourceId: "SRC-ACTA-COMITE-1124" },
    { text: "Definir política de descuentos 2027", status: "pendiente", sourceId: "SRC-ACTA-COMITE-1124" },
  ],
};
