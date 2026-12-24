import { test, expect, type Page } from '@playwright/test';
import { login, watchErrors, SHOTS } from './helpers';

const mark = <T>(page: Page, fn: (m: Window['__mark']) => T) =>
  page.evaluate(`(${fn.toString()})(window.__mark)`) as Promise<T>;
const click = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`).click();

test.describe('Hito 2: expresiones, gestos, escenas, humo y objetos', () => {
  test('panel /debug: expresiones', async ({ page }) => {
    const errors = watchErrors(page);
    await login(page, '/mark/debug');
    await expect(page.locator('#debug')).toBeVisible();
    for (const [id, name] of [
      ['alegre', 'alegre'],
      ['sorprendido', 'sorprendido'],
      ['pensativo', 'pensativo'],
      ['triste', 'triste'],
      ['neutral', 'neutral'],
    ]) {
      await click(page, `dbg-expresion-${id}`);
      await page.waitForTimeout(700);
      expect(await mark(page, (m) => m.expression)).toBe(name);
      await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-expresion-${id}.png` });
    }
    // el guiño cierra un ojo y vuelve solo a la expresión anterior
    await click(page, 'dbg-expresion-guino');
    await page.waitForTimeout(450);
    const p = await mark(page, (m) => m.pose);
    expect(p.eyeL_open).toBeLessThan(0.3);
    expect(p.eyeR_open).toBeGreaterThan(0.5);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-expresion-guino.png` });
    await expect.poll(() => mark(page, (m) => m.expression), { timeout: 3000 }).toBe('neutral');

    // sonrisa distinta entre alegre y triste
    await click(page, 'dbg-expresion-triste');
    await page.waitForTimeout(700);
    const sad = await mark(page, (m) => m.pose.mouthSmile);
    await click(page, 'dbg-expresion-alegre');
    await page.waitForTimeout(700);
    const happy = await mark(page, (m) => m.pose.mouthSmile);
    expect(happy - sad).toBeGreaterThan(1.2);
    expect(errors).toEqual([]);
  });

  test('panel /debug: gestos', async ({ page }) => {
    const errors = watchErrors(page);
    await login(page, '/mark/debug');
    const checks: Record<string, (p: Window['__mark']['pose']) => boolean> = {
      saludar: (p) => p.armR_sh > 80,
      asentir: (p) => true,
      negar: (p) => true,
      encogerse: (p) => p.armL_el > 40 && p.armR_el > 40,
      senalar: (p) => p.armR_sh > 70 && p.handR_point > 0.7,
      celebrar: (p) => p.armL_sh > 110 && p.armR_sh > 110,
      pensar: (p) => p.armR_el < -90,
    };
    for (const [id, ok] of Object.entries(checks)) {
      await click(page, `dbg-gesto-${id}`);
      await expect.poll(() => mark(page, (m) => m.gesture)).not.toBeNull();
      await page.waitForTimeout(800);
      const pose = await mark(page, (m) => m.pose);
      expect(ok(pose), `pose del gesto ${id}`).toBe(true);
      await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-gesto-${id}.png` });
      await expect.poll(() => mark(page, (m) => m.gesture), { timeout: 5000 }).toBeNull();
    }
    // asentir y negar mueven la cabeza: capturas en dos momentos distintos
    await click(page, 'dbg-gesto-negar');
    const xs: number[] = [];
    for (let i = 0; i < 6; i++) {
      xs.push(await mark(page, (m) => m.pose.headX));
      await page.waitForTimeout(110);
    }
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(5);
    await expect.poll(() => mark(page, (m) => m.gesture), { timeout: 5000 }).toBeNull();

    // teclear es en bucle hasta pulsar "parar"
    await click(page, 'dbg-gesto-teclear');
    await page.waitForTimeout(2500);
    expect(await mark(page, (m) => m.gesture)).toBe('teclear');
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-gesto-teclear.png` });
    await click(page, 'dbg-gesto-parar');
    await expect.poll(() => mark(page, (m) => m.gesture), { timeout: 3000 }).toBeNull();
    expect(errors).toEqual([]);
  });

  test('panel /debug: escenas con humo', async ({ page }) => {
    const errors = watchErrors(page);
    await login(page, '/mark/debug');
    await click(page, 'dbg-escena-escritorio');
    await page.waitForTimeout(250);
    expect(await page.locator('#effects .smoke').count()).toBe(1);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-humo-1.png` });
    await page.waitForTimeout(250);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-humo-2.png` });
    await expect.poll(() => mark(page, (m) => m.scene)).toBe('escritorio');
    await expect(page.locator('#effects .smoke')).toHaveCount(0, { timeout: 2000 });
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-escena-escritorio.png` });
    await click(page, 'dbg-gesto-teclear');
    await page.waitForTimeout(1200);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-escritorio-teclear.png` });
    await click(page, 'dbg-gesto-parar');

    await click(page, 'dbg-escena-principal');
    await expect.poll(() => mark(page, (m) => m.scene)).toBe('principal');
    await expect(page.locator('#effects .smoke')).toHaveCount(0, { timeout: 2000 });
    await page.waitForTimeout(300);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-escena-principal.png` });
    expect(errors).toEqual([]);
  });

  test('panel /debug: objetos y cartel', async ({ page }) => {
    const errors = watchErrors(page);
    await login(page, '/mark/debug');
    await page.locator('[data-testid="dbg-obj-tipo"]').selectOption('manzana');
    await page.locator('[data-testid="dbg-obj-cantidad"]').fill('5');
    await click(page, 'dbg-obj-mostrar');
    await expect.poll(() => mark(page, (m) => m.objects.length)).toBe(5);
    await page.locator('[data-testid="dbg-obj-tipo"]').selectOption('estrella');
    await page.locator('[data-testid="dbg-obj-cantidad"]').fill('3');
    await click(page, 'dbg-obj-mostrar');
    await expect.poll(() => mark(page, (m) => m.objects.length)).toBe(8);
    await page.locator('[data-testid="dbg-cartel-texto"]').fill('5 manzanas y 3 estrellas');
    await click(page, 'dbg-cartel-mostrar');
    await expect.poll(() => mark(page, (m) => m.cartel)).toBe('5 manzanas y 3 estrellas');
    await page.waitForTimeout(1200);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-objetos-8.png` });

    await page.locator('[data-testid="dbg-obj-cantidad"]').fill('2');
    await click(page, 'dbg-obj-quitar');
    await expect.poll(() => mark(page, (m) => m.objects.length)).toBe(6);
    expect(await mark(page, (m) => m.objects)).toEqual(['manzana', 'manzana', 'manzana', 'manzana', 'manzana', 'estrella']);
    await page.waitForTimeout(800);
    await expect(page.locator('#objects .objeto')).toHaveCount(6);

    // los objetos se recolocan sobre la mesa en la escena de escritorio
    await page.locator('[data-testid="dbg-obj-tipo"]').selectOption('pera');
    await page.locator('[data-testid="dbg-obj-cantidad"]').fill('2');
    await click(page, 'dbg-obj-mostrar');
    await page.locator('[data-testid="dbg-obj-tipo"]').selectOption('pelota');
    await click(page, 'dbg-obj-mostrar');
    await expect.poll(() => mark(page, (m) => m.objects.length)).toBe(10);
    await page.waitForTimeout(800);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-objetos-4-tipos.png` });
    await click(page, 'dbg-escena-escritorio');
    await expect.poll(() => mark(page, (m) => m.scene)).toBe('escritorio');
    await page.waitForTimeout(1000);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h2-objetos-escritorio.png` });

    await click(page, 'dbg-obj-limpiar');
    await expect.poll(() => mark(page, (m) => m.objects.length)).toBe(0);
    await expect.poll(() => mark(page, (m) => m.cartel)).toBe('');
    await expect(page.locator('#objects .objeto')).toHaveCount(0, { timeout: 3000 });
    await expect(page.locator('#cartel .cartel')).toHaveCount(0, { timeout: 3000 });
    expect(errors).toEqual([]);
  });

  test('estados visibles', async ({ page }) => {
    await login(page, '/mark/debug');
    for (const [id, label] of [
      ['pensando', /Pensando/],
      ['hablando', /Hablando/],
      ['trabajando', /Trabajando/],
      ['escuchando', /Escuchando/],
    ] as const) {
      await click(page, `dbg-estado-${id}`);
      await expect(page.locator('#estado')).toHaveText(label);
    }
    await page.screenshot({ path: `${SHOTS}/h2-debug-completo.png` });
  });
});
