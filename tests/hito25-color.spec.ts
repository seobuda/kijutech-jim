import { test, expect, type Page } from '@playwright/test';
import { entraEnte, persona, watchErrors, SHOTS } from './helpers';

/** Tonos que se ven en el cuerpo: cuántos píxeles vivos hay de cada sector del círculo de color. */
async function tonos(page: Page) {
  const png = (await page.locator('#stage').screenshot()).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    [c.width, c.height] = [img.width, Math.round(img.height * 0.7)];
    const x = c.getContext('2d')!;
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const n = { rojo: 0, amarillo: 0, verde: 0, cian: 0, azul: 0, rosa: 0 };
    const nombres = Object.keys(n) as (keyof typeof n)[];
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
      const [M, m] = [Math.max(r, g, b), Math.min(r, g, b)];
      if (M < 70 || (M - m) / M < 0.45) continue;
      const h = M === r ? ((g - b) / (M - m) + 6) % 6 : M === g ? (b - r) / (M - m) + 2 : (r - g) / (M - m) + 4;
      n[nombres[Math.round(h) % 6]]++;
    }
    return n;
  }, png);
}
const pon = async (page: Page, s: object, ms = 2000) => {
  await page.evaluate((x) => void window.__ente.talk.shape(x as never), s);
  await page.waitForTimeout(ms);
  return tonos(page);
};

test.describe('Hito 25: formas en color y escenas con órbitas', () => {
  test('cada forma sale con sus colores; el ente y los textos siguen siendo del suyo', async ({ page }) => {
    const errors = watchErrors(page);
    await entraEnte(page, '/debug');
    const corazon = await pon(page, { kind: 'emoji', emoji: '❤️' });
    expect(corazon.rojo).toBeGreaterThan(3000);
    const tierra = await pon(page, { kind: 'emoji', emoji: '🌍' });
    expect(tierra.azul + tierra.cian).toBeGreaterThan(3000);
    expect(tierra.verde + tierra.cian).toBeGreaterThan(1500);
    expect(tierra.rojo).toBeLessThan(300);
    // un color pedido manda sobre el suyo
    const azul = await pon(page, { kind: 'emoji', emoji: '❤️', color: '#6f8cff' });
    expect(azul.azul).toBeGreaterThan(3000);
    expect(azul.rojo).toBeLessThan(300);
    await page.screenshot({ path: `${SHOTS}/h25-corazon-azul.png` });
    // al volver no queda rastro del color
    for (const s of [{ kind: 'orbe' }, { kind: 'texto', texto: '42' }]) {
      const n = await pon(page, s);
      expect(n.rojo + n.rosa, JSON.stringify(n)).toBeLessThan(300);
    }
    expect(errors).toEqual([]);
  });

  test('sistema solar y galaxia: caben, se mueven y se puede cortar a medias', async ({ page }) => {
    const errors = watchErrors(page);
    await entraEnte(page, '/debug');
    const boton = (t: string) => page.evaluate((x) => [...document.querySelectorAll<HTMLButtonElement>('#ente-debug button')].find((b) => b.textContent === x)!.click(), t);
    await page.addStyleTag({ content: '#ente-debug{display:none!important}' });
    await boton('🪐 solar');
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${SHOTS}/h25-solar-a-medias.png` });
    await page.waitForTimeout(2000);
    const a = await page.screenshot({ path: `${SHOTS}/h25-solar-1.png` });
    // los planetas giran y se tapan: cuenta el mejor de varios momentos
    const n = await tonos(page);
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(500);
      const m = await tonos(page);
      for (const c of ['rojo', 'amarillo', 'azul'] as const) n[c] = Math.max(n[c], m[c]);
    }
    for (const c of ['rojo', 'amarillo', 'azul'] as const) expect(n[c], c).toBeGreaterThan(200);
    await page.waitForTimeout(4000);
    const b = await page.screenshot({ path: `${SHOTS}/h25-solar-2.png` });
    expect(a.equals(b)).toBe(false);
    await expect(page.locator('#stage canvas[aria-label*="Sol"]')).toHaveCount(1);
    await boton('🌌 galaxia');
    await page.waitForTimeout(900);
    await boton('🪐 solar'); // cambia de idea a mitad
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${SHOTS}/h25-corte.png` });
    await boton('🌌 galaxia');
    await page.waitForTimeout(2800);
    await page.screenshot({ path: `${SHOTS}/h25-galaxia.png` });
    expect(errors).toEqual([]);
  });

  test('sin WebGL la escena también se dibuja', async ({ page }) => {
    const errors = watchErrors(page);
    await entraEnte(page, '/debug?sin3d');
    await page.addStyleTag({ content: '#ente-debug{display:none!important}' });
    await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('#ente-debug button')].find((b) => b.textContent === '🪐 solar')!.click());
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SHOTS}/h25-2d.png` });
    expect(errors).toEqual([]);
  });

  test('se lo pides hablando y elige bien', async () => {
    const [a, b, c, d] = await Promise.all([persona(), persona(), persona(), persona()]);
    const [solar, galaxia, corazon, dibujo] = await Promise.all([
      a.di('Enséñame el sistema solar'),
      b.di('Conviértete en una galaxia con un sol y planetas distintos'),
      c.di('Conviértete en un corazón azul'),
      d.di('Dibuja la bandera de Francia'),
    ]);
    expect(solar.tools.find((t) => t.name === 'orbitas')?.input.tipo).toBe('sistema_solar');
    const g = galaxia.tools.find((t) => t.name === 'orbitas')?.input as { cuerpos: { color: string }[] };
    console.log(JSON.stringify(g));
    expect(new Set(g.cuerpos.map((x) => x.color)).size).toBeGreaterThanOrEqual(3);
    expect(corazon.tools.find((t) => t.name === 'transformarse')?.input.color ?? '💙').toMatch(/azul|💙/);
    console.log(JSON.stringify(dibujo.tools));
    expect(dibujo.tools.length).toBeGreaterThan(0);
  });

  test('pedido en la página: la galaxia con sus planetas se ve entera', async ({ page }) => {
    const errors = watchErrors(page);
    await entraEnte(page);
    await page.evaluate(() => void window.__ente.talk.send('Conviértete en una galaxia con un sol y planetas distintos'));
    await expect.poll(() => page.evaluate(() => window.__ente.shape), { timeout: 30_000 }).toBe('escena');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SHOTS}/h25-galaxia-pedida.png` });
    expect(errors).toEqual([]);
  });
});
