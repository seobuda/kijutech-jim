// Captura rápida de poses/escenas para revisar el dibujo (uso: node scripts/preview-escena.mjs URL PIN salida-prefijo)
import { chromium } from '@playwright/test';
const [url, pin, out] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await page.goto(url + '/debug');
await page.fill('#pin-input', pin);
await page.click('#pin-btn');
await page.waitForFunction(() => window.__mark?.authenticated);
const shot = (n) => page.locator('#stage').screenshot({ path: `${out}-${n}.png` });
await page.evaluate(() => window.__mark.ctrl.cambiarEscena('escritorio'));
await page.waitForTimeout(1500);
await page.evaluate(async () => {
  const m = await import('/src/scene/scenes.ts').catch(() => null);
});
await page.evaluate(() => window.__mark.behavior.setMode('trabajando'));
await page.evaluate(() => window.__mark.monitor({ query: 'tiempo Madrid hoy', status: 'resultados', results: ['El tiempo en Madrid - AEMET', 'Previsión Madrid 7 días', 'Madrid: sol y 12 grados'] }));
await page.evaluate(() => window.__mark.ctrl.gesto('teclear'));
await page.waitForTimeout(1200);
await shot('escritorio-monitor');
await page.evaluate(() => { window.__mark.ctrl.pararGesto(); window.__mark.behavior.setMode('hablando'); window.__mark.animator.mouthLevel = 0.5; });
await page.waitForTimeout(1500);
await shot('escritorio-hablando');
await page.evaluate(() => window.__mark.ctrl.mostrarObjetos('manzana', 12));
await page.waitForTimeout(2500);
await shot('escritorio-objetos');
await page.evaluate(() => { window.__mark.ctrl.limpiarObjetos(); window.__mark.animator.mouthLevel = 0; return window.__mark.ctrl.cambiarEscena('principal'); });
await page.waitForTimeout(600);
for (const turn of [-1, 1]) {
  await page.evaluate((t) => { window.__mark.behavior.setMode('reposo'); window.__mark.animator.base.headTurn = t; }, turn);
  await page.waitForTimeout(900);
  await shot(`giro${turn}`);
}
await page.evaluate(() => { window.__mark.animator.base.headTurn = 0; window.__mark.behavior.setMode('pensando'); });
await page.waitForTimeout(2200);
await shot('pensando');
await page.evaluate(() => window.__mark.behavior.setMode('hablando'));
for (let i = 0; i < 3; i++) { await page.waitForTimeout(1300); await shot(`hablando${i}`); }
await browser.close();
