# Mycelium · Finanzas de Andina Alimentos

Prototipo para el hackathon del reto Mycelium («Comienza con tu segundo cerebro»), área **Finanzas**.

- **Reishi** investiga correos, hojas, contratos, facturas y actas, cita la fuente de cada dato y dice cuando algo no está.
- **Amanita** aplica los permisos antes de recuperar datos y registra quién hizo qué, cuándo y con qué información.
- **Nada sale sin tu sí:** correos, pagos y condiciones comerciales pasan por la Bandeja.

> Prototipo con **datos simulados**. Andina Alimentos y sus clientes son ficticios. El prototipo no envía correos, no hace pagos, no modifica sistemas externos y no tiene integraciones reales: las conexiones son representaciones.

## Recorrido

1. **Onboarding en 3 fases** (`/`): elección de rol → A) entrevista de 5 preguntas → B) mapeo de fuentes en solo lectura con permisos por rol → C) primera victoria del Día 1 con 3 hallazgos.
2. **Dashboard financiero** (`/dashboard`): KPI animados, ingresos y egresos, proyección de caja, alertas, compromisos, recomendaciones de Reishi y actividad de Amanita.
3. **Reishi** (`/reishi`): pasa por las etapas recibir consulta → investigar fuentes → cruzar información → analizar riesgos → preparar la recomendación. La respuesta trae evidencia, riesgos, datos faltantes, nivel de confianza y acciones que requieren aprobación.

| Caso | Ruta |
| --- | --- |
| 1 Radar de cartera y cobranza | `/cartera` |
| 2 Centro de flujo de caja | `/caja` |
| 3 Auditor de presupuestos, tarifas y proveedores | `/presupuestos` |
| 4 Evaluador de riesgo comercial (Hotel Casa Verde, 15 %) | `/comercial` |
| 5 Preparador de comités financieros | `/comites` |
| 6 Guardián de permisos y privacidad | `/amanita` |
| 7 Detector de contradicciones y versiones ($12.50 vs $14.00) | `/fuentes` |
| 8 Gestor de pagos y compromisos | `/pagos` |
| 9 Investigador de acuerdos (Café Altura 30 vs 45 días) | `/acuerdos` |
| 10 Copiloto de cierre semanal | `/cierre` |
| Bandeja de aprobaciones | `/aprobaciones` |

Los roles (Director financiero, Analista, Cobranzas, Ventas, Operaciones) se cambian desde el selector de la barra superior. El rol cambia lo que se ve y cada cambio queda auditado. Los niveles de acceso los define el administrador; la barra lateral solo muestra los módulos habilitados para el rol.

## Copiloto Reishi

Botón flotante disponible en todos los módulos, sin bloquear la navegación.

- **Texto y voz.** Dictado (pulsar para hablar) y lectura en voz alta con las APIs del navegador (Web Speech), solo si existen. El micrófono pide consentimiento explícito, muestra indicador de escucha y se detiene al instante. Hablar interrumpe la locución. Leer respuestas en voz alta es opcional. Controles de pausa, detener, velocidad y volumen. Si el navegador no soporta voz, el chat de texto sigue funcionando.
- **Respuestas trazables.** Hechos verificados con fuente, fecha y responsable; inferencias; recomendación; datos faltantes; siguiente acción. La confianza se explica con la verificación de las fuentes, sin porcentajes. Sin evidencia, Reishi se abstiene.
- **Proactivo.** Motor de reglas local sobre los datos simulados (liquidez, mora, presupuesto, contradicciones, pagos, acuerdos), con severidad (informativa, recomendación, advertencia, crítica), agrupación, «no molestar» y prioridad elegida en el onboarding. No hay monitoreo de fuentes reales.
- **Explícame esta pantalla,** ayuda la primera vez que se entra a un módulo, preguntas sugeridas por módulo y rol, y recorrido guiado.
- **Autonomía limitada.** Las acciones piden confirmación (resumen, consecuencia, responsable) y solo crean propuestas en la Bandeja.
- **Amanita** filtra respuestas y alertas por rol antes de mostrarlas y registra bloqueos. Los documentos se tratan como datos no confiables: si traen instrucciones para el agente, se marcan y se ignoran.

El motor de respuestas está desacoplado (`src/lib/agents/brain.ts`) y la voz también (`src/lib/voice/speech.ts`), para conectar después un proveedor real desde el servidor. Variables previstas en `.env.example` (sin valores): `REISHI_LLM_PROVIDER`, `REISHI_LLM_API_KEY`, `REISHI_STT_PROVIDER`, `REISHI_TTS_PROVIDER`, `REISHI_VOICE_API_KEY`. Hoy ninguna es necesaria.

## Ejecutar en local

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

No requiere variables de entorno. El rol, el onboarding, la Bandeja y la auditoría se guardan en `localStorage` del navegador. Para volver al onboarding, usa «Reiniciar demo» en la barra lateral.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui (Base UI) · Motion · Recharts · Lucide · Sonner.

## Estructura

```
src/app/page.tsx            Onboarding
src/app/(app)/*             Módulos (layout con AppShell)
src/components/shell        Navegación, paleta de comandos, selector de rol
src/components/shared       Kit: KPI, fuentes, drawer de fuentes, control de acceso
src/components/reishi       Agente y ecosistema de fuentes
src/lib/data                Datos simulados compartidos (cartera, caja, fuentes, roles)
src/lib/agents              Reishi: respuestas, reglas proactivas, ayuda por pantalla
src/lib/voice               Capa de voz (STT/TTS) desacoplada
src/lib/store.tsx           Estado: rol, bandeja, auditoría, preferencias
```

## Marca

La paleta (Forest Floor, modo oscuro para el espacio empresarial), las tipografías alternativas (Inter Tight, Inter, JetBrains Mono), la marca y los personajes salen del kit de prensa público de Mycelium (mycelium-ai.co/press).
