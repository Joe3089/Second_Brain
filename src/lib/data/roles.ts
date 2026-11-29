import type { Access, ModuleId, ResourceId, Role, RoleId } from "@/lib/types";

export const ROLES: Role[] = [
  {
    id: "director",
    label: "Director financiero",
    person: "Martín Salazar",
    initials: "MS",
    description: "Ve toda la información financiera y aprueba acciones críticas.",
  },
  {
    id: "analista",
    label: "Analista financiero",
    person: "Lucía Paredes",
    initials: "LP",
    description: "Analiza caja, presupuestos y proveedores. Propone, no aprueba pagos.",
  },
  {
    id: "cobranzas",
    label: "Responsable de cobranzas",
    person: "Andrea Mora",
    initials: "AM",
    description: "Gestiona cartera, promesas de pago y borradores de cobranza.",
  },
  {
    id: "ventas",
    label: "Ventas",
    person: "Sofía Lozano",
    initials: "SL",
    description: "Ve resúmenes autorizados y banderas de cartera. Sin márgenes ni caja.",
  },
  {
    id: "operaciones",
    label: "Operaciones",
    person: "Diego Ramírez",
    initials: "DR",
    description: "Ve presupuesto operativo y pagos logísticos. Sin nómina, bancos ni márgenes.",
  },
];

export const roleById = (id: RoleId) => ROLES.find((r) => r.id === id)!;

export const RESOURCES: { id: ResourceId; label: string; hint: string }[] = [
  { id: "saldo_caja", label: "Saldo y proyección de caja", hint: "Extractos y flujo semanal" },
  { id: "cuentas_bancarias", label: "Cuentas bancarias", hint: "Números de cuenta y extractos completos" },
  { id: "nomina", label: "Nómina", hint: "Salarios y prestaciones del equipo" },
  { id: "margenes", label: "Márgenes detallados", hint: "Margen por cliente y producto" },
  { id: "cartera_detalle", label: "Cartera detallada", hint: "Facturas, montos y días de mora" },
  { id: "alerta_cartera", label: "Alerta de cartera", hint: "Bandera resumida por cliente" },
  { id: "presupuesto_operativo", label: "Presupuesto operativo", hint: "Transporte, empaques, mantenimiento" },
  { id: "presupuesto_total", label: "Presupuesto total", hint: "Todas las líneas y desviaciones" },
  { id: "pagos_proveedores", label: "Pagos a proveedores", hint: "Pagos pendientes y soportes" },
  { id: "precios_negociados", label: "Precios negociados", hint: "Listas y precios especiales por cliente" },
  { id: "contratos", label: "Contratos", hint: "Contratos con clientes y proveedores" },
  { id: "human_os", label: "Human OS de cada persona", hint: "Diario, salud y finanzas personales" },
];

export const PERMISSIONS: Record<RoleId, Record<ResourceId, Access>> = {
  director: {
    saldo_caja: "full", cuentas_bancarias: "full", nomina: "full", margenes: "full",
    cartera_detalle: "full", alerta_cartera: "full", presupuesto_operativo: "full",
    presupuesto_total: "full", pagos_proveedores: "full", precios_negociados: "full",
    contratos: "full", human_os: "none",
  },
  analista: {
    saldo_caja: "full", cuentas_bancarias: "summary", nomina: "summary", margenes: "full",
    cartera_detalle: "full", alerta_cartera: "full", presupuesto_operativo: "full",
    presupuesto_total: "full", pagos_proveedores: "full", precios_negociados: "full",
    contratos: "full", human_os: "none",
  },
  cobranzas: {
    saldo_caja: "summary", cuentas_bancarias: "none", nomina: "none", margenes: "none",
    cartera_detalle: "full", alerta_cartera: "full", presupuesto_operativo: "none",
    presupuesto_total: "none", pagos_proveedores: "none", precios_negociados: "summary",
    contratos: "summary", human_os: "none",
  },
  ventas: {
    saldo_caja: "none", cuentas_bancarias: "none", nomina: "none", margenes: "none",
    cartera_detalle: "none", alerta_cartera: "full", presupuesto_operativo: "none",
    presupuesto_total: "none", pagos_proveedores: "none", precios_negociados: "summary",
    contratos: "summary", human_os: "none",
  },
  operaciones: {
    saldo_caja: "none", cuentas_bancarias: "none", nomina: "none", margenes: "none",
    cartera_detalle: "none", alerta_cartera: "none", presupuesto_operativo: "full",
    presupuesto_total: "none", pagos_proveedores: "summary", precios_negociados: "none",
    contratos: "summary", human_os: "none",
  },
};

/** Acceso a módulos por rol. "summary" = vista resumida autorizada. */
export const MODULE_ACCESS: Record<RoleId, Partial<Record<ModuleId, Access>>> = {
  director: {
    dashboard: "full", reishi: "full", cartera: "full", caja: "full", presupuestos: "full",
    comercial: "full", comites: "full", pagos: "full", acuerdos: "full", cierre: "full",
    aprobaciones: "full", fuentes: "full", amanita: "full",
  },
  analista: {
    dashboard: "full", reishi: "full", cartera: "full", caja: "full", presupuestos: "full",
    comercial: "full", comites: "full", pagos: "full", acuerdos: "full", cierre: "full",
    aprobaciones: "full", fuentes: "full", amanita: "summary",
  },
  cobranzas: {
    dashboard: "summary", reishi: "full", cartera: "full", caja: "summary", comercial: "summary",
    acuerdos: "full", aprobaciones: "full", fuentes: "full", amanita: "summary",
  },
  ventas: {
    dashboard: "summary", reishi: "full", comercial: "summary", acuerdos: "full",
    fuentes: "summary", aprobaciones: "summary", amanita: "summary",
  },
  operaciones: {
    dashboard: "summary", reishi: "full", presupuestos: "summary", pagos: "summary",
    fuentes: "summary", aprobaciones: "summary", amanita: "summary",
  },
};

export const DENIAL_REASONS: Partial<Record<ModuleId, string>> = {
  cartera: "La cartera detallada incluye montos y días de mora por cliente. Tu rol solo ve la bandera resumida de alerta.",
  caja: "El saldo y la proyección de caja muestran cuentas bancarias y nómina. Están reservados a Finanzas.",
  presupuestos: "El presupuesto total incluye nómina y márgenes. Solo Finanzas y Operaciones (vista operativa) pueden verlo.",
  comercial: "La evaluación comercial usa márgenes por cliente.",
  comites: "Las actas del comité financiero contienen decisiones de caja y nómina.",
  pagos: "Los pagos a proveedores contienen cuentas bancarias y contratos.",
  cierre: "El cierre semanal consolida caja, nómina y márgenes.",
  acuerdos: "Los acuerdos comerciales con clientes están reservados a Finanzas, Cobranzas y Ventas.",
  amanita: "El registro completo de auditoría es visible para la dirección financiera.",
};
