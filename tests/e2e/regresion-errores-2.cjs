// Regresión de la segunda ronda de incidencias. Uso: npm run dev y luego npm run test:e2e
const { chromium } = require('playwright-core');
const BASE = process.env.BASE || 'http://localhost:3000';
const LS = 'mycelium-finance-demo-v1';
const results = [];
const ok = (id, cond, info = '') => results.push({ id, pass: !!cond, info });

// Simula speechSynthesis para contar lo que se encola (Chrome automatizado no trae voces)
const mockSpeech = () => {
  window.__spoken = [];
  class U { constructor(t) { this.text = t; } }
  window.SpeechSynthesisUtterance = U;
  const synth = {
    speaking: false, paused: false, q: [],
    getVoices: () => [],
    speak(u) { window.__spoken.push(u.text); this.q.push(u); if (this.q.length === 1) this._next(); },
    _next() { const u = this.q[0]; if (!u) { this.speaking = false; return; } this.speaking = true; u.onstart && u.onstart(); setTimeout(() => { this.q.shift(); u.onend && u.onend(); this._next(); }, 5); },
    cancel() { this.q = []; this.speaking = false; }, pause() {}, resume() {},
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
};

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(mockSpeech);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));

  // 1) Ayuda de primera visita y aviso proactivo no se superponen
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.evaluate((k) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem(k, JSON.stringify({ role: 'director', onboarded: true })); }, LS);
  await p.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  await p.getByText(/Primera vez en/).waitFor({ timeout: 6000 });
  await p.waitForTimeout(2500);
  const toastsWhileHelp = await p.locator('[data-sonner-toast]').count();
  ok('N1 sin aviso proactivo mientras se ve la ayuda', toastsWhileHelp === 0, String(toastsWhileHelp));
  await p.getByRole('button', { name: 'Ahora no' }).click();
  const shown = await p.locator('[data-sonner-toast]').first().waitFor({ timeout: 5000 }).then(() => true, () => false);
  ok('N1 el aviso aparece después de cerrar la ayuda', shown);
  const helpGone = !(await p.getByText(/Primera vez en/).isVisible());
  ok('N1 ayuda y aviso nunca a la vez', helpGone);

  // 2) Escuchar lee la respuesta completa en fragmentos
  await p.getByRole('button', { name: /Copiloto Reishi/ }).click();
  const panel = p.getByRole('dialog', { name: 'Copiloto Reishi' });
  await panel.getByLabel('Pregunta para Reishi').fill('¿Qué clientes debo llamar hoy para cobrar?');
  await panel.getByRole('button', { name: 'Enviar' }).click();
  await panel.getByText(/Siguiente acción/i).waitFor({ timeout: 6000 });
  await p.evaluate(() => (window.__spoken = []));
  await panel.getByRole('button', { name: 'Escuchar' }).last().click();
  await p.waitForTimeout(1500);
  const spoken = await p.evaluate(() => window.__spoken);
  const joined = spoken.join(' ');
  ok('N2 la lectura se divide en fragmentos cortos', spoken.length > 3 && spoken.every((t) => t.length <= 200), `${spoken.length} fragmentos`);
  ok('N2 se lee hasta el final', /Nada se ejecuta sin tu aprobación/.test(joined) && /Datos faltantes/.test(joined));
  ok('N2 no parte cifras decimales', !spoken.some((t) => /\$\d+\.$/.test(t)));
  await panel.getByRole('button', { name: /Minimizar/ }).click();

  // 3) El informe del comité se ve completo en la Bandeja
  await p.goto(BASE + '/comites', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /Preparar informe/ }).click();
  await p.getByRole('button', { name: /Enviar a aprobación|Enviar a la bandeja|Pedir aprobación/ }).first().waitFor({ timeout: 8000 });
  await p.getByRole('button', { name: /Enviar a aprobación|Enviar a la bandeja|Pedir aprobación/ }).first().click();
  await p.getByRole('button', { name: 'Ver bandeja' }).click();
  await p.waitForURL('**/aprobaciones?id=*');
  await p.getByText('Informe completo').waitFor({ timeout: 5000 }).catch(() => {});
  const bandeja = await p.locator('body').innerText();
  ok('N3 la Bandeja muestra el informe completo', /Informe completo/i.test(bandeja) && /4\. Decisiones que se piden/.test(bandeja) && /2\. Caja/.test(bandeja));

  // 4) Tarjetas de contradicciones sin desbordarse
  for (const w of [1280, 1024, 390]) {
    await p.setViewportSize({ width: w, height: 800 });
    await p.goto(BASE + '/fuentes', { waitUntil: 'networkidle' });
    await p.waitForTimeout(800);
    const overflow = await p.evaluate(() =>
      [...document.querySelectorAll('.card')].filter((c) => c.scrollWidth > c.clientWidth + 1).length,
    );
    ok(`N4 fuentes sin desborde a ${w}px`, overflow === 0, String(overflow));
  }

  ok('N5 sin errores de página', errs.length === 0, errs.slice(0, 3).join(' | '));
  for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.id}${r.info && !r.pass ? '  -> ' + r.info : ''}`);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} OK`);
  process.exitCode = results.every((r) => r.pass) ? 0 : 1;
  await b.close();
})().catch((e) => { console.error('FATAL', e.message.split('\n')[0]); for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.id}  ${r.info}`); process.exit(1); });
