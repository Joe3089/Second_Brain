export type RoleId = "director" | "analista" | "cobranzas" | "ventas" | "operaciones";

export type ModuleId =
  | "dashboard"
  | "reishi"
  | "cartera"
  | "caja"
  | "presupuestos"
  | "comercial"
  | "comites"
  | "pagos"
  | "acuerdos"
  | "cierre"
  | "aprobaciones"
  | "fuentes"
  | "amanita";

/** Recursos sensibles controlados por Amanita */
export type ResourceId =
  | "saldo_caja"
  | "cuentas_bancarias"
  | "nomina"
  | "margenes"
  | "cartera_detalle"
  | "alerta_cartera"
  | "presupuesto_operativo"
  | "presupuesto_total"
  | "pagos_proveedores"
  | "precios_negociados"
  | "contratos"
  | "human_os";

export type Access = "full" | "summary" | "none";

export interface Role {
  id: RoleId;
  label: string;
  person: string;
  initials: string;
  description: string;
}

export type SourceType =
  | "factura"
  | "hoja"
  | "contrato"
  | "correo"
  | "acta"
  | "orden"
  | "reunion"
  | "whatsapp"
  | "extracto";

export type Verification = "verificado" | "parcial" | "inconsistente" | "sin_aprobacion";

export interface Source {
  id: string;
  name: string;
  type: SourceType;
  origin: "Gmail" | "Google Drive" | "Hojas de cálculo" | "WhatsApp" | "Google Calendar" | "Slack" | "Sistema contable";
  date: string;
  owner: string;
  supports: string;
  verification: Verification;
  excerpt: string;
  inconsistency?: string;
  restricted?: ResourceId;
}

export type Risk = "bajo" | "medio" | "alto";

export interface Client {
  id: string;
  name: string;
  contact: string;
  contactRole: string;
  segment: string;
  terms: number;
  monthlyVolume: number;
  marginPct: number;
  paymentScore: number;
}

export type InvoiceStatus = "vencida" | "por_vencer" | "pagada" | "en_gestion";

export interface Invoice {
  id: string;
  clientId: string;
  amount: number;
  issued: string;
  due: string;
  status: InvoiceStatus;
  daysLate: number;
  risk: Risk;
  promise?: { date: string; by: string; kept: boolean | null; sourceId: string };
  sourceIds: string[];
  note: string;
}

export interface Payment {
  id: string;
  supplier: string;
  concept: string;
  amount: number;
  due: string;
  invoiceRef: string;
  orderRef: string;
  contractRef: string;
  budgetLine: string;
  supports: { label: string; ok: boolean }[];
  flags: string[];
  sourceIds: string[];
  responsible: string;
}

export type ApprovalStatus = "pendiente" | "aprobado" | "rechazado" | "cambios";

export interface Approval {
  id: string;
  title: string;
  kind: "correo" | "pago" | "informe" | "condicion_comercial" | "acta" | "ajuste";
  agent: "Reishi" | "Amanita" | "Truffle" | "Celia";
  responsible: string;
  createdAt: string;
  status: ApprovalStatus;
  amount?: number;
  summary: string;
  body?: string;
  sourceIds: string[];
  module: ModuleId;
  /** Alternativas excluyentes del mismo problema: elegir una retira las demás */
  group?: string;
}

/** Severidad de una intervención proactiva de Reishi */
export type NotifyLevel = "informativa" | "recomendacion" | "advertencia" | "critica";

export interface Prefs {
  /** Severidad mínima que puede interrumpir */
  notifyLevel: NotifyLevel;
  /** Señal elegida como prioridad 1 en el onboarding */
  topSignal: string;
  /** No molestar: solo se muestran alertas críticas en el panel, sin avisos emergentes */
  dnd: boolean;
  /** Reishi lee sus respuestas en voz alta (opt-in) */
  voiceReplies: boolean;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  actorType: "humano" | "agente";
  action: "consulta" | "propuesta" | "aprobacion" | "rechazo" | "cambios" | "acceso_denegado" | "cambio_rol" | "lectura" | "descarte";
  detail: string;
  resource?: string;
  result: "permitido" | "denegado" | "registrado";
}
