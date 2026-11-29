import type { Approval, AuditEntry } from "@/lib/types";

export const INITIAL_APPROVALS: Approval[] = [
  {
    id: "APR-201", title: "Recordatorio de cobro a Hotel Casa Verde", kind: "correo", agent: "Reishi",
    responsible: "Andrea Mora", createdAt: "2026-11-28T08:12:00", status: "pendiente", amount: 2400, module: "cartera",
    summary: "Borrador de seguimiento por FAC-1042 tras la promesa incumplida del 25 nov.",
    body: "Hola Paula,\n\nTe escribo por la factura FAC-1042 por $2,400, que venció el 4 de noviembre. En tu correo del 18 de noviembre nos confirmaste el pago para el 25, y aún no lo vemos reflejado.\n\n¿Nos ayudas con una nueva fecha o con el soporte de pago si ya salió?\n\nGracias,\nAndrea Mora\nCobranzas · Andina Alimentos",
    sourceIds: ["SRC-FAC-1042", "SRC-MAIL-PAULA", "SRC-EXTRACTO-NOV"],
  },
  {
    id: "APR-202", title: "Pago a Tostadora Los Andes", kind: "pago", agent: "Reishi",
    responsible: "Martín Salazar", createdAt: "2026-11-28T08:30:00", status: "pendiente", amount: 2100, module: "pagos",
    summary: "Soportes completos: factura, OC-778, acta de recepción y contrato. Dentro del presupuesto de café verde.",
    sourceIds: ["SRC-OC-778", "SRC-PRESUPUESTO"],
  },
  {
    id: "APR-203", title: "Retener pago T-554-B a Ruta Norte", kind: "pago", agent: "Amanita",
    responsible: "Martín Salazar", createdAt: "2026-11-28T08:41:00", status: "pendiente", amount: 750, module: "pagos",
    summary: "Posible duplicado de T-554. Reishi propone retener y pedir aclaración al proveedor.",
    sourceIds: ["SRC-FAC-RN-554"],
  },
  {
    id: "APR-204", title: "Respuesta a Café Altura sobre plazo", kind: "correo", agent: "Reishi",
    responsible: "Sofía Lozano", createdAt: "2026-11-27T17:05:00", status: "pendiente", module: "acuerdos",
    summary: "Aclara que el plazo vigente es 30 días según contrato y que el cambio a 45 no fue aprobado.",
    body: "Hola Martín,\n\nRevisamos con Finanzas el tema del plazo. El contrato marco de 2026 establece 30 días (cláusula 5.1) y el cambio a 45 días no quedó aprobado en el comité del 28 de octubre.\n\nPodemos revisar una ampliación en el comité de enero si la cartera queda al día. ¿Te parece si agendamos una llamada corta la próxima semana?\n\nSaludos,\nSofía Lozano\nVentas · Andina Alimentos",
    sourceIds: ["SRC-CONTRATO-ALTURA", "SRC-ACTA-1028", "SRC-WA-ALTURA-1022"],
  },
  {
    id: "APR-199", title: "Informe de cierre semana 47", kind: "informe", agent: "Reishi",
    responsible: "Martín Salazar", createdAt: "2026-11-21T18:00:00", status: "aprobado", module: "cierre",
    summary: "Cierre de la semana 47 consolidado y aprobado.",
    sourceIds: ["SRC-FLUJO"],
  },
];

export const INITIAL_AUDIT: AuditEntry[] = [
  { id: "AU-1", at: "2026-11-28T07:58:00", actor: "Reishi", actorType: "agente", action: "lectura", detail: "Leyó extracto bancario semana 48 con permiso de Finanzas", resource: "Cuentas bancarias", result: "permitido" },
  { id: "AU-2", at: "2026-11-28T08:12:00", actor: "Reishi", actorType: "agente", action: "propuesta", detail: "Preparó borrador de cobro para Hotel Casa Verde (APR-201). No enviado.", resource: "Cartera detallada", result: "registrado" },
  { id: "AU-3", at: "2026-11-28T08:30:00", actor: "Reishi", actorType: "agente", action: "propuesta", detail: "Propuso pago a Tostadora Los Andes por $2,100 (APR-202)", resource: "Pagos a proveedores", result: "registrado" },
  { id: "AU-4", at: "2026-11-28T08:41:00", actor: "Amanita", actorType: "agente", action: "propuesta", detail: "Detectó posible factura duplicada T-554-B y propuso retención (APR-203)", resource: "Pagos a proveedores", result: "registrado" },
  { id: "AU-5", at: "2026-11-27T16:20:00", actor: "Diego Ramírez", actorType: "humano", action: "acceso_denegado", detail: "Intentó abrir el calendario de nómina de diciembre", resource: "Nómina", result: "denegado" },
  { id: "AU-6", at: "2026-11-27T15:02:00", actor: "Sofía Lozano", actorType: "humano", action: "consulta", detail: "Preguntó a Reishi por el estado de cartera de Café Altura. Recibió solo la bandera de alerta.", resource: "Alerta de cartera", result: "permitido" },
  { id: "AU-7", at: "2026-11-21T18:20:00", actor: "Martín Salazar", actorType: "humano", action: "aprobacion", detail: "Aprobó informe de cierre semana 47 (APR-199)", resource: "Cierre semanal", result: "registrado" },
];
