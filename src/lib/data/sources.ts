import type { Source } from "@/lib/types";

/** Fuentes simuladas. Ningún dato corresponde a registros reales de Andina Alimentos. */
export const SOURCES: Source[] = [
  // Facturas
  { id: "SRC-FAC-1042", name: "Factura FAC-1042 · Hotel Casa Verde", type: "factura", origin: "Sistema contable", date: "2026-10-05", owner: "Martín Salazar", supports: "Monto $2,400 · vence 4 nov 2026", verification: "verificado", excerpt: "Café de origen Huila 1 kg x 120 und, harina panadera x 40 bultos. Total $2,400. Plazo 30 días.", restricted: "cartera_detalle" },
  { id: "SRC-FAC-1047", name: "Factura FAC-1047 · Café Altura", type: "factura", origin: "Sistema contable", date: "2026-10-11", owner: "Martín Salazar", supports: "Monto $1,850 · vence 10 nov 2026", verification: "inconsistente", excerpt: "Café de origen 1 kg x 148 und a $12.50. Total $1,850. Plazo 30 días.", inconsistency: "El cliente aplica 45 días de plazo; el contrato marco dice 30.", restricted: "cartera_detalle" },
  { id: "SRC-FAC-1051", name: "Factura FAC-1051 · Restaurante Brasa", type: "factura", origin: "Sistema contable", date: "2026-10-16", owner: "Martín Salazar", supports: "Monto $1,200 · vence 15 nov 2026", verification: "verificado", excerpt: "Harina 00 x 30 bultos, café espresso 1 kg x 20 und. Total $1,200.", restricted: "cartera_detalle" },
  { id: "SRC-FAC-1055", name: "Factura FAC-1055 · Hostal La Ceiba", type: "factura", origin: "Sistema contable", date: "2026-10-21", owner: "Martín Salazar", supports: "Monto $850 · vence 20 nov 2026", verification: "verificado", excerpt: "Café de origen 1 kg x 68 und. Total $850.", restricted: "cartera_detalle" },
  { id: "SRC-FAC-1060", name: "Factura FAC-1060 · Mercado El Sol", type: "factura", origin: "Sistema contable", date: "2026-11-05", owner: "Martín Salazar", supports: "Monto $3,100 · vence 5 dic 2026", verification: "verificado", excerpt: "Pedido mensual surtido de harinas y café molido. Total $3,100.", restricted: "cartera_detalle" },
  { id: "SRC-FAC-1063", name: "Factura FAC-1063 · Panadería Trigo Fino", type: "factura", origin: "Sistema contable", date: "2026-11-08", owner: "Martín Salazar", supports: "Monto $980 · vence 8 dic 2026", verification: "verificado", excerpt: "Harina panadera x 35 bultos. Total $980.", restricted: "cartera_detalle" },
  { id: "SRC-FAC-1066", name: "Factura FAC-1066 · Hotel Casa Verde", type: "factura", origin: "Sistema contable", date: "2026-11-12", owner: "Martín Salazar", supports: "Monto $1,700 · vence 12 dic 2026", verification: "verificado", excerpt: "Café de origen 1 kg x 85 und, harina x 20 bultos. Total $1,700.", restricted: "cartera_detalle" },

  // Correos y WhatsApp
  { id: "SRC-MAIL-PAULA", name: "Correo de Paula Ríos · promesa de pago", type: "correo", origin: "Gmail", date: "2026-11-18", owner: "Andrea Mora", supports: "Promesa de pago FAC-1042 para el 25 nov", verification: "verificado", excerpt: "Hola Andrea, confirmamos el pago de la factura 1042 para el martes 25 de noviembre. Saludos, Paula Ríos, Compras.", restricted: "cartera_detalle" },
  { id: "SRC-MAIL-DESCUENTO", name: "Correo de Paula Ríos · solicitud de descuento", type: "correo", origin: "Gmail", date: "2026-11-24", owner: "Sofía Lozano", supports: "Solicitud de 15 % de descuento para 2027", verification: "verificado", excerpt: "Para renovar el suministro de 2027 necesitamos un 15 % de descuento sobre la lista vigente y mantener 30 días de plazo." },
  { id: "SRC-WA-BRASA", name: "WhatsApp con Camila Ortega · Restaurante Brasa", type: "whatsapp", origin: "WhatsApp", date: "2026-11-21", owner: "Andrea Mora", supports: "Promesa de pago FAC-1051 para el 2 dic", verification: "parcial", excerpt: "Camila: Andrea, te pago la 1051 el martes 2 de diciembre sin falta, apenas entre lo del puente.", inconsistency: "Compromiso por chat, sin confirmación escrita del área contable del cliente." },
  { id: "SRC-MAIL-ALTURA-1015", name: "Correo a Martín Rey · propuesta 30 días", type: "correo", origin: "Gmail", date: "2026-10-15", owner: "Sofía Lozano", supports: "Propuesta de plazo de 30 días", verification: "verificado", excerpt: "Martín, como conversamos, te propongo mantener el plazo de pago en 30 días y el precio de $12.50 por kilo para las 3 sedes." },
  { id: "SRC-WA-ALTURA-1022", name: "WhatsApp con Martín Rey · conversación 45 días", type: "whatsapp", origin: "WhatsApp", date: "2026-10-22", owner: "Sofía Lozano", supports: "Conversación sobre ampliar a 45 días", verification: "sin_aprobacion", excerpt: "Martín Rey: ¿podemos pasar a 45 días? Sofía: Lo reviso con Finanzas y te confirmo.", inconsistency: "Conversación informal. No hay confirmación ni aprobación de Finanzas." },
  { id: "SRC-ACTA-1028", name: "Acta comité comercial · 28 oct", type: "acta", origin: "Google Drive", date: "2026-10-28", owner: "Laura Gómez", supports: "Revisión de condiciones Café Altura", verification: "sin_aprobacion", excerpt: "Punto 4: Café Altura pide 45 días. Queda pendiente análisis de cartera. No se aprueba cambio de plazo.", inconsistency: "No existe aprobación formal del plazo de 45 días." },
  { id: "SRC-CONTRATO-ALTURA", name: "Contrato marco Café Altura 2026", type: "contrato", origin: "Google Drive", date: "2026-02-03", owner: "Laura Gómez", supports: "Plazo de pago 30 días · precio pactado por lista", verification: "verificado", excerpt: "Cláusula 5.1: El cliente pagará a 30 días calendario desde la fecha de factura. Cláusula 6.2: Los precios siguen la lista vigente salvo aprobación escrita.", restricted: "contratos" },

  // Precios y contradicciones
  { id: "SRC-LISTA-V7", name: "Lista de precios 2026 v7", type: "hoja", origin: "Hojas de cálculo", date: "2026-09-01", owner: "Martín Salazar", supports: "Café de origen 1 kg · $14.00", verification: "verificado", excerpt: "SKU CAF-ORG-1K · Café de origen Huila 1 kg · Precio lista $14.00 · vigente desde 1 sep 2026.", restricted: "precios_negociados" },
  { id: "SRC-PROP-ALTURA-V3", name: "Propuesta Café Altura v3", type: "contrato", origin: "Google Drive", date: "2026-10-15", owner: "Sofía Lozano", supports: "Café de origen 1 kg · $12.50", verification: "inconsistente", excerpt: "Precio especial: $12.50 por kilo para pedidos de 3 sedes. Aprobado por: (vacío).", inconsistency: "Precio 12 % menor que la lista v7 sin aprobación formal identificada.", restricted: "precios_negociados" },

  // Caja
  { id: "SRC-EXTRACTO-NOV", name: "Extracto bancario semana 48", type: "extracto", origin: "Sistema contable", date: "2026-11-28", owner: "Martín Salazar", supports: "Saldo actual $14,650", verification: "verificado", excerpt: "Saldo disponible al cierre del 28 nov: $14,650. Cuenta corriente terminada en ··42.", restricted: "cuentas_bancarias" },
  { id: "SRC-FLUJO", name: "Flujo de caja semanal 2026", type: "hoja", origin: "Hojas de cálculo", date: "2026-11-27", owner: "Lucía Paredes", supports: "Ingresos $18,500 · egresos $14,200 semana 48", verification: "verificado", excerpt: "Semana 48: ingresos $18,500, egresos $14,200. Proyección 4 semanas con umbral crítico de $10,000.", restricted: "saldo_caja" },
  { id: "SRC-NOMINA", name: "Calendario de nómina diciembre", type: "hoja", origin: "Hojas de cálculo", date: "2026-11-20", owner: "Martín Salazar", supports: "Nómina quincenal + prima de diciembre", verification: "verificado", excerpt: "Pagos de nómina: 5 dic $6,200 y 19 dic $6,200 + prima $2,900.", restricted: "nomina" },

  // Proveedores y pagos
  { id: "SRC-OC-778", name: "Orden de compra OC-778 · Tostadora Los Andes", type: "orden", origin: "Google Drive", date: "2026-11-03", owner: "Diego Ramírez", supports: "Café verde 300 kg · $2,100", verification: "verificado", excerpt: "OC-778: 300 kg café verde a $7.00/kg. Total $2,100. Entrega 10 nov." },
  { id: "SRC-OC-781", name: "Orden de compra OC-781 · Molinos del Valle", type: "orden", origin: "Google Drive", date: "2026-11-06", owner: "Diego Ramírez", supports: "Harina 50 bultos · $1,450", verification: "parcial", excerpt: "OC-781: 50 bultos harina panadera a $29.00. Total $1,450.", inconsistency: "Falta el acta de recepción firmada en bodega." },
  { id: "SRC-FAC-RN-554", name: "Facturas T-554 y T-554-B · Transportes Ruta Norte", type: "factura", origin: "Gmail", date: "2026-11-19", owner: "Diego Ramírez", supports: "Fletes semana 46 · $750", verification: "inconsistente", excerpt: "T-554 (14 nov) $750 y T-554-B (19 nov) $750, mismo servicio: fletes ruta norte semana 46.", inconsistency: "Posible factura duplicada: mismo concepto, monto y semana." },
  { id: "SRC-TARIFA-SIERRA", name: "Correo Empaques Sierra · nueva tarifa", type: "correo", origin: "Gmail", date: "2026-10-30", owner: "Diego Ramírez", supports: "Bolsa kraft 1 kg pasa de $0.42 a $0.50", verification: "sin_aprobacion", excerpt: "A partir de noviembre la bolsa kraft con válvula pasa a $0.50 la unidad.", inconsistency: "El contrato fija $0.42 hasta mar 2027. No hay adenda firmada." },
  { id: "SRC-CONTRATO-SIERRA", name: "Contrato Empaques Sierra 2026", type: "contrato", origin: "Google Drive", date: "2026-03-15", owner: "Laura Gómez", supports: "Precio fijo $0.42 por unidad hasta mar 2027", verification: "verificado", excerpt: "Cláusula 3: precio fijo de $0.42 por unidad durante 12 meses. Cambios requieren adenda firmada por ambas partes.", restricted: "contratos" },
  { id: "SRC-TARIFA-RN", name: "Correo Ruta Norte · ajuste de tarifa 12 %", type: "correo", origin: "Gmail", date: "2026-10-25", owner: "Diego Ramírez", supports: "Tarifa de flete +12 % desde noviembre", verification: "parcial", excerpt: "Por aumento del combustible ajustamos la tarifa de flete en 12 % desde el 1 de noviembre.", inconsistency: "Aceptado por Operaciones sin pasar por Finanzas." },
  { id: "SRC-PRESUPUESTO", name: "Presupuesto 2026 aprobado", type: "hoja", origin: "Hojas de cálculo", date: "2026-01-15", owner: "Martín Salazar", supports: "Presupuesto mensual por categoría", verification: "verificado", excerpt: "Presupuesto mensual: café verde $24,000, harinas $12,000, transporte $4,500, empaques $2,800, mantenimiento $1,500, marketing $1,200.", restricted: "presupuesto_total" },

  // Reuniones y comités
  { id: "SRC-ACTA-COMITE-1124", name: "Acta comité financiero · 24 nov", type: "acta", origin: "Google Drive", date: "2026-11-24", owner: "Martín Salazar", supports: "Decisiones de la semana 48", verification: "verificado", excerpt: "1) Priorizar cobro de Casa Verde. 2) No ampliar plazos sin análisis de cartera. 3) Revisar tarifa de Ruta Norte. Pendiente: política de descuentos 2027." },
  { id: "SRC-CAL-COMITE", name: "Evento · Comité financiero semanal", type: "reunion", origin: "Google Calendar", date: "2026-12-01", owner: "Martín Salazar", supports: "Lunes 1 dic · 9:00 · Laura, Martín, Lucía, Andrea", verification: "verificado", excerpt: "Comité financiero semanal. Sala de juntas y videollamada." },
  { id: "SRC-REUNION-CASAVERDE", name: "Llamada con Paula Ríos · 24 nov (min 12:40)", type: "reunion", origin: "Google Calendar", date: "2026-11-24", owner: "Sofía Lozano", supports: "Contexto de la solicitud de descuento", verification: "verificado", excerpt: "Min 12:40. Paula: el hotel abre una segunda sede en marzo y quiere concentrar compras con un solo proveedor." },
];

export const sourceById = (id: string) => SOURCES.find((s) => s.id === id);

export const SOURCE_TYPE_LABEL: Record<Source["type"], string> = {
  factura: "Factura",
  hoja: "Hoja de cálculo",
  contrato: "Contrato",
  correo: "Correo",
  acta: "Acta",
  orden: "Orden de compra",
  reunion: "Reunión",
  whatsapp: "WhatsApp",
  extracto: "Extracto",
};
