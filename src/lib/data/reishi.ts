import type { ResourceId } from "@/lib/types";

export interface ReishiAnswer {
  id: string;
  question: string;
  keywords: string[];
  requires?: ResourceId;
  /** Si el rol solo tiene acceso "summary" a requires, se muestra esto */
  summaryAnswer?: string;
  headline: string;
  findings: { text: string; sourceId: string }[];
  risks: string[];
  missing: string[];
  actions: { label: string; approvalTitle: string; module: string }[];
  confidence: number;
  sourcesScanned: number;
  connectors: string[];
}

export const STAGES = [
  "Recibiendo consulta",
  "Investigando fuentes",
  "Cruzando información",
  "Analizando riesgos",
  "Preparando recomendación",
  "Respuesta lista",
];

export const REISHI_ANSWERS: ReishiAnswer[] = [
  {
    id: "q-liquidez",
    question: "¿Vamos a tener problemas de caja en diciembre?",
    keywords: ["caja", "liquidez", "diciembre", "flujo", "saldo"],
    requires: "saldo_caja",
    headline: "Sí, en la semana 51 (15-19 dic) el saldo proyectado cae a $8,750, por debajo del umbral de $10,000.",
    findings: [
      { text: "Saldo actual de $14,650 al cierre del 28 nov.", sourceId: "SRC-EXTRACTO-NOV" },
      { text: "La semana 51 concentra nómina ($6,200) y prima de diciembre ($2,900).", sourceId: "SRC-NOMINA" },
      { text: "Hay $6,300 en cartera vencida que aliviaría la presión si se cobra en S49.", sourceId: "SRC-FLUJO" },
      { text: "Casa Verde incumplió su promesa de pago del 25 nov.", sourceId: "SRC-MAIL-PAULA" },
    ],
    risks: ["Si Casa Verde y Café Altura no pagan, el saldo de S51 bajaría a cerca de $4,200."],
    missing: ["No tengo confirmación escrita de Restaurante Brasa sobre el pago del 2 dic."],
    actions: [
      { label: "Preparar plan de cobro de vencidas", approvalTitle: "Plan de cobro priorizado de cartera vencida", module: "cartera" },
      { label: "Proponer reprogramar pago de café verde OC-790", approvalTitle: "Reprogramar pago OC-790 a S52", module: "pagos" },
    ],
    confidence: 86,
    sourcesScanned: 14,
    connectors: ["Hojas de cálculo", "Sistema contable", "Gmail", "WhatsApp"],
  },
  {
    id: "q-casaverde",
    question: "¿Conviene darle 15 % de descuento a Hotel Casa Verde?",
    keywords: ["casa verde", "descuento", "15", "hotel"],
    requires: "margenes",
    summaryAnswer: "Hotel Casa Verde tiene una alerta de cartera activa. La decisión sobre el descuento está en revisión de Finanzas. Tu rol no ve márgenes ni montos.",
    headline: "No es recomendable en las condiciones actuales. Sería viable un 7 % condicionado a pagar la cartera vencida y a un anticipo.",
    findings: [
      { text: "Tiene $2,400 vencidos con 24 días de mora y $1,700 por vencer.", sourceId: "SRC-FAC-1042" },
      { text: "Incumplió la promesa de pago del 25 nov.", sourceId: "SRC-MAIL-PAULA" },
      { text: "Pide 15 % sobre la lista vigente y mantener 30 días.", sourceId: "SRC-MAIL-DESCUENTO" },
      { text: "Abre segunda sede en marzo: el volumen podría crecer.", sourceId: "SRC-REUNION-CASAVERDE" },
    ],
    risks: ["Con 15 % el margen bruto del cliente pasa de 26 % a 11 %.", "Premiar a un cliente en mora crea un precedente para Café Altura."],
    missing: ["No hay compromiso de volumen escrito para la segunda sede."],
    actions: [
      { label: "Enviar a evaluación comercial", approvalTitle: "Contraoferta 7 % condicionada a Casa Verde", module: "comercial" },
    ],
    confidence: 81,
    sourcesScanned: 11,
    connectors: ["Gmail", "Sistema contable", "Google Calendar"],
  },
  {
    id: "q-altura",
    question: "¿Qué acordamos con Café Altura sobre el plazo de pago?",
    keywords: ["altura", "plazo", "45", "acordamos", "acuerdo"],
    headline: "El plazo vigente es 30 días. Los 45 días se conversaron por WhatsApp el 22 oct pero nunca se aprobaron.",
    findings: [
      { text: "15 oct: Sofía propone por correo mantener 30 días.", sourceId: "SRC-MAIL-ALTURA-1015" },
      { text: "22 oct: Martín Rey pide 45 días por WhatsApp. Es una conversación, no un acuerdo.", sourceId: "SRC-WA-ALTURA-1022" },
      { text: "28 oct: el acta del comité no aprueba el cambio.", sourceId: "SRC-ACTA-1028" },
      { text: "Contrato marco, cláusula 5.1: 30 días.", sourceId: "SRC-CONTRATO-ALTURA" },
    ],
    risks: ["El cliente ya opera como si tuviera 45 días: FAC-1047 lleva 18 días de mora."],
    missing: ["No hay ninguna aprobación formal de 45 días en las fuentes conectadas."],
    actions: [
      { label: "Preparar respuesta aclaratoria al cliente", approvalTitle: "Respuesta a Café Altura sobre plazo vigente", module: "acuerdos" },
    ],
    confidence: 94,
    sourcesScanned: 9,
    connectors: ["Gmail", "WhatsApp", "Google Drive"],
  },
  {
    id: "q-proveedores",
    question: "¿Qué proveedores se salieron del presupuesto este mes?",
    keywords: ["proveedor", "presupuesto", "desviación", "tarifa", "gasto"],
    requires: "presupuesto_operativo",
    headline: "Transporte (+18.9 %) y Empaques (+20 %) superan el presupuesto por cambios de tarifa sin aprobación de Finanzas.",
    findings: [
      { text: "Ruta Norte subió 12 % la tarifa desde nov. Operaciones aceptó sin Finanzas.", sourceId: "SRC-TARIFA-RN" },
      { text: "Posible factura duplicada T-554-B por $750.", sourceId: "SRC-FAC-RN-554" },
      { text: "Empaques Sierra cobra $0.50 por unidad; contrato fija $0.42.", sourceId: "SRC-TARIFA-SIERRA" },
      { text: "El contrato exige adenda firmada para cambios de precio.", sourceId: "SRC-CONTRATO-SIERRA" },
    ],
    risks: ["Sobrecosto anualizado estimado de $10,600 si no se corrige."],
    missing: ["No encontré la segunda orden de servicio que justifique T-554-B."],
    actions: [
      { label: "Proponer retener T-554-B", approvalTitle: "Retener pago T-554-B y pedir aclaración", module: "pagos" },
      { label: "Preparar reclamo a Empaques Sierra", approvalTitle: "Reclamo de tarifa a Empaques Sierra", module: "presupuestos" },
    ],
    confidence: 88,
    sourcesScanned: 12,
    connectors: ["Gmail", "Google Drive", "Hojas de cálculo"],
  },
  {
    id: "q-cartera",
    question: "¿Qué clientes debo llamar hoy para cobrar?",
    keywords: ["cobrar", "llamar", "cartera", "mora", "vencid", "clientes"],
    requires: "cartera_detalle",
    summaryAnswer: "Hotel Casa Verde y Café Altura tienen alerta de cartera activa. Antes de ofrecer condiciones nuevas, coordina con Cobranzas.",
    headline: "Prioriza Hotel Casa Verde y Café Altura: suman $4,250 vencidos con riesgo alto.",
    findings: [
      { text: "Casa Verde: $2,400, 24 días, promesa incumplida.", sourceId: "SRC-FAC-1042" },
      { text: "Café Altura: $1,850, 18 días, disputa de plazo.", sourceId: "SRC-FAC-1047" },
      { text: "Brasa: $1,200, promesa para el 2 dic por WhatsApp.", sourceId: "SRC-WA-BRASA" },
      { text: "La Ceiba: $850, primer retraso del año.", sourceId: "SRC-FAC-1055" },
    ],
    risks: ["La cartera vencida creció 21 % frente a la semana anterior."],
    missing: [],
    actions: [
      { label: "Preparar borradores de cobro", approvalTitle: "Borradores de cobro para 4 clientes", module: "cartera" },
    ],
    confidence: 92,
    sourcesScanned: 10,
    connectors: ["Sistema contable", "Gmail", "WhatsApp"],
  },
  {
    id: "q-nomina",
    question: "¿Cuánto se paga de nómina en diciembre?",
    keywords: ["nómina", "nomina", "salario", "sueldo", "prima"],
    requires: "nomina",
    headline: "En diciembre se pagan $15,300: dos quincenas de $6,200 y prima de $2,900.",
    findings: [{ text: "Calendario de nómina de diciembre.", sourceId: "SRC-NOMINA" }],
    risks: ["La segunda quincena coincide con la semana de menor caja."],
    missing: [],
    actions: [],
    confidence: 97,
    sourcesScanned: 3,
    connectors: ["Hojas de cálculo"],
  },
];

export const SUGGESTED = REISHI_ANSWERS.map((a) => a.question).slice(0, 5);

export function matchAnswer(q: string) {
  const t = q.toLowerCase();
  let best: { a: ReishiAnswer; score: number } | null = null;
  for (const a of REISHI_ANSWERS) {
    const score = a.keywords.filter((k) => t.includes(k)).length;
    if (score > 0 && (!best || score > best.score)) best = { a, score };
  }
  return best?.a ?? null;
}
