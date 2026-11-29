// Uso: npm run dev (otra terminal) y luego npm run test:e2e. Variables: BASE (URL) y CHROME_PATH.
// Regresión de las incidencias del PDF "errores a corregir" + copiloto Reishi
const { chromium } = require('playwright-core');
const BASE = process.env.BASE || 'http://localhost:3000';
const SHOTS = require('os').tmpdir() + '/';
const LS = 'mycelium-finance-demo-v1';
const results = [];
const ok = (id, cond, info = '') => { results.push({ id, pass: !!cond, info }); };

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));

  // ---------- Onboarding ----------
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Empezar entrevista/ }).click();
  for (let i = 0; i < 2; i++) await p.getByRole('button', { name: /Siguiente/ }).click();
  // E1: pregunta 3 de selección única
  const radios = p.getByRole('radio');
  ok('E1 pregunta 3 es de selección única (radios)', (await radios.count()) === 4);
  await p.getByRole('radio', { name: /Mora mayor/ }).click();
  await p.getByRole('radio', { name: /Factura duplicada/ }).click();
  const checked = await p.locator('[role=radio][aria-checked=true]').allInnerTexts();
  ok('E1 solo queda una opción marcada', checked.length === 1 && /Factura duplicada/.test(checked[0]), checked.join('|'));
  await p.getByRole('button', { name: /Siguiente/ }).click();
  await p.getByRole('button', { name: /Siguiente/ }).click();
  // E2: pregunta 5 ya no deja elegir qué ve el rol
  const q5 = await p.locator('main, body').innerText();
  ok('E2 pregunta 5 no permite elegir permisos', !/Qué no debe ver tu rol/.test(q5) && /lo define el administrador/.test(q5));
  await p.getByRole('button', { name: /Mapear fuentes/ }).click();
  await p.getByText('¿Dónde vive la información de Finanzas?').waitFor();
  const perm = await p.locator('body').innerText();
  ok('E2 permisos en fase B marcados como definidos por el administrador', /Definidos por el administrador/.test(perm));
  await p.getByRole('button', { name: /Leer fuentes/ }).click();
  await p.getByRole('button', { name: /Ver mi primer día/ }).waitFor({ state: 'visible' });
  await p.waitForFunction(() => ![...document.querySelectorAll('button')].find((b) => /Ver mi primer día/.test(b.textContent))?.disabled, null, { timeout: 15000 });
  await p.getByRole('button', { name: /Ver mi primer día/ }).click();
  // E3: botón Atrás en fase C
  const back = p.getByRole('button', { name: /Atrás/ });
  ok('E3 fase C tiene botón Atrás', (await back.count()) === 1);
  await back.click();
  ok('E3 Atrás vuelve a la fase B', await p.getByText('¿Dónde vive la información de Finanzas?').waitFor({ timeout: 4000 }).then(() => true, () => false));
  await p.getByRole('button', { name: /Ver mi primer día/ }).click();
  await p.getByRole('button', { name: /Entrar a mi espacio/ }).click();
  await p.waitForURL('**/dashboard');
  await p.waitForTimeout(1500);
  const prefs = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).prefs, LS);
  ok('E1 prioridad elegida se guarda', prefs.topSignal === 'Factura duplicada', JSON.stringify(prefs));

  // ---------- Dashboard ----------
  // E4: valores visibles en la gráfica de proyección
  await p.waitForTimeout(1500);
  const labels = await p.locator('.recharts-label-list text').allTextContents();
  ok('E4 gráfica de saldo muestra valores', labels.some((t) => /\$\d+(\.\d)?k/.test(t)), labels.slice(0, 6).join(' '));
  await p.screenshot({ path: SHOTS + 'e4-dashboard.png' });
  // E5: qué es la bandeja + enlace
  const recTxt = await p.locator('body').innerText();
  ok('E5 recomendaciones explican la Bandeja', /Bandeja de aprobaciones: ahí esperan tu sí/.test(recTxt));
  await p.getByRole('button', { name: /Pedir aprobación/ }).first().click();
  // E7: el aviso lleva a la bandeja
  const toastBtn = p.getByRole('button', { name: 'Ver bandeja' });
  await toastBtn.waitFor({ timeout: 5000 });
  await toastBtn.click();
  await p.waitForURL('**/aprobaciones?id=*');
  await p.waitForTimeout(800);
  const focused = await p.locator('li[id^=apr-] [aria-expanded=true]').count();
  ok('E7 notificación abre la propuesta en la Bandeja', focused === 1);
  ok('E5 la Bandeja explica qué es', /¿Qué es la Bandeja\?/.test(await p.locator('body').innerText()));

  // ---------- Cierre: regenerar ----------
  await p.goto(BASE + '/cierre', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Generar informe/ }).waitFor();
  await p.waitForFunction(() => ![...document.querySelectorAll('button')].find((b) => /Generar informe/.test(b.textContent))?.disabled, null, { timeout: 15000 });
  await p.getByRole('button', { name: /Generar informe/ }).click();
  const ta = p.getByLabel('Informe de cierre');
  await ta.waitFor();
  await p.waitForTimeout(1500);
  const r1 = await ta.inputValue();
  await p.getByRole('button', { name: /Regenerar/ }).click();
  await p.waitForTimeout(1600);
  const r2 = await ta.inputValue();
  ok('E6 Regenerar cambia el informe', r1 !== r2 && r2.length > 50, `${r1.length} -> ${r2.length}`);

  // ---------- Cartera: ficha de cliente ----------
  await p.goto(BASE + '/cartera', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Casa Verde', exact: true }).first().click();
  await p.getByText('Ficha de cliente').waitFor({ timeout: 4000 }).catch(() => {});
  const sheet = await p.locator('body').innerText();
  ok('E8 botón abre la ficha del cliente', /Ficha de cliente/i.test(sheet) && /Saldo abierto/.test(sheet));
  await p.keyboard.press('Escape');

  // ---------- Caja: alternativas excluyentes + extracto ----------
  await p.goto(BASE + '/caja', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Elegir esta' }).first().click();
  await p.waitForTimeout(500);
  const alt1 = await p.locator('[role=radiogroup] [role=radio]').allInnerTexts();
  ok('E10 al elegir una alternativa las demás quedan de respaldo', alt1.filter((t) => /Elegida/.test(t)).length === 1 && alt1.filter((t) => /Respaldo/.test(t)).length >= 1);
  await p.getByRole('button', { name: 'Cambiar a esta' }).first().click();
  await p.waitForTimeout(500);
  const st = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).approvals.filter((a) => a.group === 'caja-s51'), LS);
  ok('E10 cambiar retira la anterior: una sola activa', st.filter((a) => a.status === 'pendiente').length === 1 && st.filter((a) => a.status === 'rechazado').length === 1, JSON.stringify(st.map((a) => a.status)));
  await p.getByText('Extracto bancario semana 48').first().click().catch(() => {});
  await p.waitForTimeout(500);
  const drawer = await p.locator('body').innerText();
  ok('E9 cuenta enmascarada con **', /terminada en \*\*42/.test(drawer) && !/··42/.test(drawer));
  await p.keyboard.press('Escape');

  // ---------- Presupuestos: 0 en el eje ----------
  await p.goto(BASE + '/presupuestos', { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: 'Comercial', exact: true }).click().catch(async () => p.getByText('Comercial', { exact: true }).first().click());
  await p.waitForTimeout(900);
  const ticks = await p.locator('.recharts-cartesian-axis-tick-value').allTextContents();
  ok('E11 eje de desviación incluye 0 %', ticks.includes('0%'), ticks.join(' '));
  await p.screenshot({ path: SHOTS + 'e11-presupuestos.png' });

  // ---------- Comités: documentos organizados ----------
  await p.goto(BASE + '/comites', { waitUntil: 'networkidle' });
  await p.getByRole('tab', { name: /Documentos/ }).click();
  await p.waitForTimeout(500);
  const docs = await p.locator('body').innerText();
  ok('E12 documentos agrupados por tipo', /Facturas y extractos/.test(docs) && /Correos y mensajes/.test(docs) && /Punto \d de la agenda/.test(docs));
  await p.screenshot({ path: SHOTS + 'e12-comites.png' });

  // ---------- Operaciones: sin botones bloqueados ----------
  await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.role = 'operaciones'; localStorage.setItem(k, JSON.stringify(s)); }, LS);
  await p.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  const nav = await p.locator('[data-tour=nav]').first().innerText();
  ok('E13 Operaciones no ve módulos bloqueados', !/Acuerdos y promesas|Cierre semanal|Evaluación comercial|Comités|Cartera/.test(nav), nav.replace(/\n/g, ' | '));

  // ---------- Reiniciar onboarding ----------
  await p.getByRole('button', { name: /Reiniciar demo/ }).click();
  await p.waitForURL(BASE + '/');
  await p.waitForTimeout(800);
  ok('E14 reiniciar vuelve a la elección de rol', await p.getByRole('button', { name: /Empezar entrevista/ }).isVisible());

  // ---------- Copiloto ----------
  await p.evaluate((k) => localStorage.setItem(k, JSON.stringify({ role: 'director', onboarded: true })), LS);
  await p.goto(BASE + '/caja', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  ok('C1 aviso de primera visita', await p.getByText(/Primera vez en/).isVisible());
  await p.getByRole('button', { name: 'Explícame', exact: true }).click();
  await p.waitForTimeout(800);
  const panel = p.getByRole('dialog', { name: 'Copiloto Reishi' });
  ok('C2 explica la pantalla', /Alternativas/.test(await panel.innerText()));
  await panel.getByLabel('Pregunta para Reishi').fill('¿Vamos a tener problemas de caja en diciembre?');
  await panel.getByRole('button', { name: 'Enviar' }).click();
  await p.waitForTimeout(2200);
  const ans = await panel.innerText();
  ok('C3 respuesta separa hechos, inferencias, recomendación, faltantes y siguiente acción', ['HECHOS VERIFICADOS', 'INFERENCIAS', 'RECOMENDACIÓN', 'DATOS FALTANTES', 'SIGUIENTE ACCIÓN'].every((h) => ans.toUpperCase().includes(h)));
  ok('C3 confianza explicable sin porcentaje', /fuentes verificadas/.test(ans) && !/Confianza\s*\d+ %/.test(ans));
  await panel.getByRole('button', { name: /^Preparar:/ }).first().click();
  ok('C4 acción crítica pide confirmación', /Confirmar:/.test(await panel.innerText()));
  await panel.getByRole('button', { name: 'Cancelar' }).click();
  await panel.getByLabel('Pregunta para Reishi').fill('¿Cuál es el clima en Lima?');
  await panel.getByRole('button', { name: 'Enviar' }).click();
  await p.waitForTimeout(2200);
  ok('C5 se abstiene sin evidencia', /Prefiero no adivinar/.test(await panel.innerText()));
  await panel.getByRole('tab', { name: /Alertas/ }).click();
  const al = await panel.innerText();
  ok('C6 alertas proactivas con severidad', /Crítica|Advertencia/.test(al) && /Detección local simulada/.test(al));
  await p.screenshot({ path: SHOTS + 'c-copilot.png' });

  // Permisos en el copiloto: Ventas pregunta por nómina
  await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.role = 'ventas'; localStorage.setItem(k, JSON.stringify(s)); }, LS);
  await p.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1200);
  await p.getByRole('button', { name: /Copiloto Reishi/ }).click();
  const panel2 = p.getByRole('dialog', { name: 'Copiloto Reishi' });
  await panel2.getByLabel('Pregunta para Reishi').fill('¿Cuánto se paga de nómina en diciembre?');
  await panel2.getByRole('button', { name: 'Enviar' }).click();
  await p.waitForTimeout(2200);
  const v = await panel2.innerText();
  ok('C7 Amanita bloquea nómina para Ventas', /Amanita bloqueó/.test(v) && !/\$6,200/.test(v));
  await panel2.getByRole('tab', { name: /Alertas/ }).click();
  const va = await panel2.innerText();
  ok('C8 alertas de Ventas sin montos de caja ni nómina', !/\$8,750|\$6,200/.test(va), '');

  // Voz no soportada en Chrome headless: el chat de texto sigue
  ok('C9 sin errores de consola', errs.length === 0, errs.slice(0, 3).join(' || '));

  // Móvil
  const m = await b.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto(BASE + '/', { waitUntil: 'networkidle' });
  await m.evaluate((k) => localStorage.setItem(k, JSON.stringify({ role: 'director', onboarded: true, seenHelp: { dashboard: true } })), LS);
  await m.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  await m.waitForTimeout(1500);
  await m.getByRole('button', { name: /Copiloto Reishi/ }).click();
  await m.waitForTimeout(400);
  const box = await m.getByRole('dialog', { name: 'Copiloto Reishi' }).boundingBox();
  ok('R1 panel cabe en móvil', box && box.x >= 0 && box.x + box.width <= 390, JSON.stringify(box));
  await m.screenshot({ path: SHOTS + 'r1-mobile.png' });

  for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.id}${r.info && !r.pass ? '  -> ' + r.info : ''}`);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} OK`);
  process.exitCode = results.every((r) => r.pass) ? 0 : 1;
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.id}  ${r.pass ? '' : r.info}`); process.exit(1); });
