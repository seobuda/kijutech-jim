import { test, expect } from '@playwright/test';
import { login, watchErrors, SHOTS } from './helpers';

test.describe('Hito 1: servidor, PIN y personaje', () => {
  test('la API exige PIN', async ({ request }) => {
    const r = await request.get('/api/ping');
    expect(r.status()).toBe(401);
    const bad = await request.post('/api/login', { data: { pin: '0000' } });
    expect(bad.status()).toBe(401);
  });

  test('PIN incorrecto muestra error y el correcto entra', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/mark');
    await expect(page.locator('#pin-screen')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/h1-pin.png` });
    await page.locator('#pin-input').fill('9999');
    await page.locator('#pin-btn').click();
    await expect(page.locator('#pin-error')).toHaveText(/incorrecto/i);
    // el 401 del login fallido aparece en consola como recurso fallido: lo ignoramos
    errors.length = 0;
    await page.locator('#pin-input').fill('4321');
    await page.locator('#pin-btn').click();
    await expect(page.locator('#pin-screen')).toBeHidden();
    const ping = await page.evaluate(() => fetch('/api/ping').then((r) => r.status));
    expect(ping).toBe(200);
    // al recargar ya hay sesión: solo pide tocar "Empezar"
    await page.reload();
    await expect(page.locator('#pin-btn')).toHaveText('Empezar');
    await expect(page.locator('#pin-input')).toBeHidden();
    await page.locator('#pin-btn').click();
    await expect(page.locator('#pin-screen')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('personaje visible y con capa siempre activa', async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);
    await expect(page.locator('#estado')).toHaveText(/Escuchando/);

    // el personaje cabe entero dentro del escenario
    const stageBox = (await page.locator('#stage').boundingBox())!;
    const markBox = (await page.locator('#mark').boundingBox())!;
    expect(markBox.y).toBeGreaterThanOrEqual(stageBox.y);
    expect(markBox.x).toBeGreaterThanOrEqual(stageBox.x);
    expect(markBox.x + markBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width);
    expect(markBox.y + markBox.height).toBeLessThanOrEqual(stageBox.y + stageBox.height + 1);
    expect(markBox.height).toBeGreaterThan(stageBox.height * 0.6);

    // varias capturas separadas en el tiempo: deben cambiar (respiración, cabeza)
    const shots: Buffer[] = [];
    const poses: number[] = [];
    for (let i = 0; i < 3; i++) {
      shots.push(await page.locator('#stage').screenshot({ path: `${SHOTS}/h1-idle-${i}.png` }));
      poses.push(await page.evaluate(() => window.__mark.pose.headRot));
      await page.waitForTimeout(700);
    }
    expect(shots[0].equals(shots[1]) && shots[1].equals(shots[2])).toBe(false);
    expect(new Set(poses.map((p) => p.toFixed(2))).size).toBeGreaterThan(1);

    // parpadeo: en ~7 s debe haber parpadeado al menos una vez
    await expect.poll(() => page.evaluate(() => window.__mark.blinkCount), { timeout: 8000 }).toBeGreaterThan(0);

    // pupilas siguen el toque: tocar arriba a la izquierda -> pupilas a la izquierda y arriba
    await page.mouse.move(20, 120);
    await page.waitForTimeout(400);
    const left = await page.evaluate(() => ({ x: window.__mark.pose.pupilX, y: window.__mark.pose.pupilY }));
    await page.mouse.move(370, 700);
    await page.waitForTimeout(400);
    const right = await page.evaluate(() => ({ x: window.__mark.pose.pupilX, y: window.__mark.pose.pupilY }));
    expect(left.x).toBeLessThan(-0.3);
    expect(left.y).toBeLessThan(0);
    expect(right.x).toBeGreaterThan(0.3);
    expect(right.y).toBeGreaterThan(0);
    await page.screenshot({ path: `${SHOTS}/h1-mira-abajo-derecha.png` });

    await page.screenshot({ path: `${SHOTS}/h1-completo.png` });
    expect(errors).toEqual([]);
  });

  test('manifest PWA disponible', async ({ request }) => {
    const r = await request.get('/manifest.webmanifest');
    expect(r.ok()).toBe(true);
    const m = await r.json();
    expect(m.display).toBe('standalone');
  });
});
