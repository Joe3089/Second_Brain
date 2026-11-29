/** Ayuda contextual de Reishi: qué hace cada pantalla, sus opciones y preguntas sugeridas por módulo y rol */
import type { ModuleId, RoleId } from "@/lib/types";

export interface ScreenOption {
  name: string;
  what: string;
  data: string;
  consequence: string;
  permission: string;
}

export interface ScreenHelp {
  title: string;
  summary: string;
  whenToUse: string;
  options: ScreenOption[];
  questions: string[];
}

const Q = {
  caja: "¿Vamos a tener problemas de caja en diciembre?",
  descuento: "¿Conviene darle 15 % de descuento a Hotel Casa Verde?",
  altura: "¿Qué acordamos con Café Altura sobre el plazo de pago?",
  proveedores: "¿Qué proveedores se salieron del presupuesto este mes?",
  cobrar: "¿Qué clientes debo llamar hoy para cobrar?",
  nomina: "¿Cuánto se paga de nómina en diciembre?",
};

export const SCREEN_HELP: Record<ModuleId, ScreenHelp> = {
  dashboard: {
    title: "Dashboard financiero",
    summary: "Resumen de la semana: caja, ingresos y egresos, cartera vencida, pagos pendientes, alertas, compromisos y recomendaciones.",
    whenToUse: "Al empezar el día, para saber qué atender primero.",
    options: [
      { name: "KPI", what: "Cifras clave con su fuente.", data: "Extracto, flujo, cartera y pagos simulados.", consequence: "Solo lectura.", permission: "Cada KPI se bloquea si tu rol no puede verlo." },
      { name: "Alertas y riesgos", what: "Lista filtrable por severidad.", data: "Reglas del motor proactivo.", consequence: "Te lleva al módulo del problema.", permission: "Amanita oculta las alertas de datos restringidos." },
      { name: "Pedir aprobación", what: "Envía una recomendación a la Bandeja.", data: "Fuentes citadas en la tarjeta.", consequence: "Crea una propuesta pendiente. No ejecuta nada.", permission: "Cualquiera puede proponer; decide el responsable." },
    ],
    questions: [Q.caja, Q.cobrar, Q.proveedores],
  },
  reishi: {
    title: "Reishi",
    summary: "Investigación guiada: Reishi recibe tu pregunta, revisa fuentes, cruza datos, analiza riesgos y prepara una recomendación.",
    whenToUse: "Cuando necesitas una respuesta con evidencia y no sabes en qué documento está.",
    options: [
      { name: "Preguntar", what: "Escribe o usa una pregunta sugerida.", data: "Fuentes autorizadas para tu rol.", consequence: "Queda registrada la consulta.", permission: "Si la respuesta usa datos restringidos, Amanita la bloquea o la resume." },
    ],
    questions: [Q.caja, Q.descuento, Q.altura],
  },
  cartera: {
    title: "Cartera y cobranzas",
    summary: "Quién debe, cuánto, desde cuándo y qué prometió. Reishi prepara borradores de cobro.",
    whenToUse: "Para decidir a quién llamar o escribir hoy.",
    options: [
      { name: "Filtros", what: "Busca por cliente, estado o riesgo.", data: "Facturas simuladas.", consequence: "Solo cambia la vista.", permission: "Cartera detallada." },
      { name: "Ficha de cliente", what: "Saldo, facturas, promesas y puntaje de pago.", data: "Facturas y correos.", consequence: "Amanita registra la consulta.", permission: "El margen solo aparece si tu rol puede ver márgenes." },
      { name: "Borrador de cobro", what: "Texto editable para el cliente.", data: "Factura, promesa y extracto.", consequence: "Va a la Bandeja. No se envía ningún correo.", permission: "Aprueba el responsable de cobranzas o la dirección." },
    ],
    questions: [Q.cobrar, Q.descuento],
  },
  caja: {
    title: "Flujo de caja",
    summary: "Saldo actual, proyección de cuatro semanas, escenarios y alternativas cuando el saldo baja del umbral de $10,000.",
    whenToUse: "Antes de comprometer pagos grandes o cuando hay una alerta de liquidez.",
    options: [
      { name: "Escenarios", what: "Base, optimista y pesimista ajustan las entradas.", data: "Proyección simulada.", consequence: "Solo cambia la vista.", permission: "Saldo de caja." },
      { name: "Alternativas", what: "Tres formas de cubrir la misma semana. Eliges una.", data: "Cartera, órdenes y nómina.", consequence: "Solo la elegida va a la Bandeja. Las otras quedan de respaldo.", permission: "Decide la dirección financiera." },
    ],
    questions: [Q.caja, Q.nomina],
  },
  presupuestos: {
    title: "Riesgos y presupuestos",
    summary: "Presupuesto contra gasto real por categoría, tolerancia del 10 % y comparación de factura, contrato y orden.",
    whenToUse: "Antes de aprobar un pago o al cierre de mes.",
    options: [
      { name: "Filtro por tipo", what: "Operativo, materia prima o comercial.", data: "Presupuesto 2026 simulado.", consequence: "Solo cambia la vista.", permission: "Operaciones ve la vista operativa." },
      { name: "Gráfica de desviación", what: "Barra por categoría con 0 % y la línea de tolerancia del 10 %.", data: "Gasto real.", consequence: "Solo lectura.", permission: "Presupuesto." },
    ],
    questions: [Q.proveedores],
  },
  comercial: {
    title: "Evaluación comercial",
    summary: "Simula descuento, volumen y plazo para un cliente y entrega una recomendación: viable, condicionada o no recomendable.",
    whenToUse: "Antes de responder una solicitud de descuento.",
    options: [
      { name: "Simulador", what: "Ajusta descuento, crecimiento y plazo.", data: "Margen, cartera y volumen.", consequence: "Solo cambia el cálculo.", permission: "Ventas ve la bandera de cartera, no los montos." },
      { name: "Proponer condición", what: "Envía la contraoferta a la Bandeja.", data: "Resultado del simulador.", consequence: "No cambia ninguna condición real.", permission: "Aprueba la dirección financiera." },
    ],
    questions: [Q.descuento],
  },
  comites: {
    title: "Comités financieros",
    summary: "Agenda con evidencia, documentos agrupados por tipo, decisiones anteriores e informe del comité.",
    whenToUse: "El día anterior al comité.",
    options: [
      { name: "Agenda", what: "Incluye o quita puntos.", data: "Fuentes de cada punto.", consequence: "Cambia la duración y el informe.", permission: "Comité financiero." },
      { name: "Preparar informe", what: "Reishi consolida cartera, caja y presupuesto.", data: "Datos de los demás módulos.", consequence: "Borrador para revisar.", permission: "Comité financiero." },
    ],
    questions: [Q.caja, Q.proveedores],
  },
  pagos: {
    title: "Pagos y compromisos",
    summary: "Pagos pendientes con sus soportes: factura, orden, acta y contrato. Detecta duplicados y tarifas fuera de contrato.",
    whenToUse: "Antes de autorizar un pago.",
    options: [
      { name: "Aprobar o retener", what: "Propone la decisión a la Bandeja.", data: "Soportes del pago.", consequence: "Simulado. Mycelium nunca paga ni transfiere.", permission: "Aprueba la dirección financiera." },
    ],
    questions: [Q.proveedores],
  },
  acuerdos: {
    title: "Acuerdos y promesas",
    summary: "Cronología de lo propuesto, lo conversado y lo aprobado con cada cliente.",
    whenToUse: "Cuando un cliente dice que algo se acordó.",
    options: [
      { name: "Cronología", what: "Distingue propuesta, conversación y acuerdo aprobado.", data: "Contratos, correos, WhatsApp y actas.", consequence: "Solo lectura.", permission: "Finanzas, Cobranzas y Ventas." },
      { name: "Borrador de respuesta", what: "Respuesta al cliente con la condición vigente.", data: "Contrato marco.", consequence: "Va a la Bandeja. No se envía.", permission: "Aprueba el responsable." },
    ],
    questions: [Q.altura],
  },
  cierre: {
    title: "Cierre semanal",
    summary: "Consolida ingresos, egresos, cartera, pagos y desviaciones; compara con la semana anterior y redacta el informe.",
    whenToUse: "El viernes, al cerrar la semana.",
    options: [
      { name: "Formato del informe", what: "Ejecutivo, detallado o en viñetas.", data: "Cierre S48 y S47.", consequence: "Regenerar reemplaza tus ediciones.", permission: "Cierre semanal." },
      { name: "Enviar a aprobación", what: "Manda el informe a la Bandeja.", data: "Texto editado.", consequence: "No se distribuye hasta aprobarlo.", permission: "Aprueba la dirección." },
    ],
    questions: [Q.caja, Q.cobrar],
  },
  aprobaciones: {
    title: "Bandeja de aprobaciones",
    summary: "Todo lo que Reishi o Amanita prepararon y espera una decisión humana: aprobar, pedir cambios o descartar.",
    whenToUse: "Cuando una notificación te avisa que algo espera tu sí.",
    options: [
      { name: "Aprobar", what: "Registra la decisión.", data: "Evidencia de la propuesta.", consequence: "En el prototipo nada sale de la aplicación.", permission: "El responsable o la dirección financiera." },
      { name: "Pedir cambios o descartar", what: "Devuelve o archiva la propuesta.", data: "Tu nota.", consequence: "Queda en la auditoría.", permission: "El responsable o la dirección financiera." },
    ],
    questions: [Q.cobrar],
  },
  fuentes: {
    title: "Fuentes y documentos",
    summary: "Catálogo de fuentes simuladas, estado de verificación y comparación de versiones en conflicto.",
    whenToUse: "Cuando dos documentos dicen cosas distintas.",
    options: [
      { name: "Comparar versiones", what: "Muestra ambas versiones con fecha y responsable.", data: "Documentos en conflicto.", consequence: "Reishi no elige una versión por ti.", permission: "Las fuentes restringidas aparecen bloqueadas." },
    ],
    questions: [Q.altura, Q.proveedores],
  },
  amanita: {
    title: "Auditoría de Amanita",
    summary: "Matriz de permisos por rol y registro de quién consultó, propuso, aprobó o fue bloqueado.",
    whenToUse: "Para revisar accesos o explicar por qué algo se bloqueó.",
    options: [
      { name: "Matriz de permisos", what: "Qué ve cada rol: completo, resumen o bloqueado.", data: "Política del administrador.", consequence: "Solo lectura. Los niveles los define el administrador.", permission: "Dirección financiera ve el registro completo." },
    ],
    questions: [Q.nomina],
  },
};

/** Preguntas sugeridas según módulo y rol (Ventas y Operaciones no reciben preguntas que serían bloqueadas) */
export function suggestedFor(module: ModuleId, role: RoleId) {
  const base = SCREEN_HELP[module]?.questions ?? [];
  const byRole: Partial<Record<RoleId, string[]>> = {
    ventas: [Q.descuento, Q.altura],
    operaciones: [Q.proveedores],
    cobranzas: [Q.cobrar, Q.altura],
  };
  const extra = byRole[role];
  return [...new Set(extra ? [...extra, ...base.filter((q) => extra.includes(q))] : base)].slice(0, 3);
}
