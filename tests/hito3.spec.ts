import { test, expect, type Page } from '@playwright/test';
import { login, watchErrors, SHOTS } from './helpers';

const mark = <T>(page: Page, fn: (m: Window['__mark']) => T) =>
  page.evaluate(`(${fn.toString()})(window.__mark)`) as Promise<T>;

async function sendAndWait(page: Page, text: string) {
  const before = await mark(page, (m) => m.replies.length);
  await page.locator('#texto').fill(text);
  await page.locator('#enviar').click();
  await expect.poll(() => mark(page, (m) => m.replies.length), { timeout: 60_000 }).toBe(before + 1);
  return mark(page, (m) => m.replies[m.replies.length - 1]);
}

test.describe('Hito 3: chat de texto con Claude y herramientas', () => {
  test('la API de chat exige PIN', async ({ request }) => {
    const r = await request.post('/api/chat', { data: { mensaje: 'hola' } });
    expect(r.status()).toBe(401);
  });

  test('circuito completo en modo texto (llamada real a Claude)', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await login(page);

    // 1) enviar mensaje -> pensando -> respuesta en streaming -> herramientas -> escuchando
    await page.locator('#texto').fill('¡Hola Mark! Enséñame tres manzanas y luego quita una. ¿Cuántas quedan?');
    await page.locator('#enviar').click();
    await expect(page.locator('#estado')).toHaveText(/Pensando|Hablando/);
    await expect(page.locator('#enviar')).toBeDisabled();
    await expect.poll(() => mark(page, (m) => m.replies.length), { timeout: 60_000 }).toBe(1);
    const r1 = await mark(page, (m) => m.replies[0]);
    console.log('Respuesta 1:', r1.text, '\nHerramientas:', JSON.stringify(r1.tools));
    expect(r1.error).toBeUndefined();
    expect(r1.text.length).toBeGreaterThan(5);
    expect(r1.text).not.toMatch(/[*#]|^- /m); // sin markdown
    const names = r1.tools.map((t) => t.name);
    expect(names).toContain('mostrar_objetos');
    expect(names).toContain('quitar_objetos');
    // las herramientas se ejecutaron en el personaje
    expect(await mark(page, (m) => m.objects)).toEqual(['manzana', 'manzana']);
    const acciones = await mark(page, (m) => m.acciones.map((a) => a.nombre));
    expect(acciones).toContain('mostrar_objetos');
    expect(acciones).toContain('quitar_objetos');
    // estados recorridos
    const estados = await mark(page, (m) => m.acciones.filter((a) => a.nombre === 'estado').map((a) => a.args[0]));
    expect(estados).toEqual(expect.arrayContaining(['pensando', 'hablando']));
    expect(estados.at(-1)).toBe('escuchando');
    await expect(page.locator('#estado')).toHaveText(/Escuchando/);
    await expect(page.locator('#subtitulo')).not.toBeEmpty();
    await expect(page.locator('#enviar')).toBeEnabled();
    await page.screenshot({ path: `${SHOTS}/h3-respuesta-1.png` });

    // 2) segundo turno: el historial y el estado de la escena se mantienen
    const r2 = await sendAndWait(page, 'Ahora añade dos estrellas. ¿Cuántas cosas hay en total?');
    console.log('Respuesta 2:', r2.text, '\nHerramientas:', JSON.stringify(r2.tools));
    expect(r2.error).toBeUndefined();
    const objs = await mark(page, (m) => m.objects);
    expect(objs.filter((o) => o === 'estrella').length).toBe(2);
    expect(objs.filter((o) => o === 'manzana').length).toBe(2);
    expect(r2.text).toMatch(/cuatro|4/i);
    await page.screenshot({ path: `${SHOTS}/h3-respuesta-2.png` });

    // 3) una petición de gesto y escena
    const r3 = await sendAndWait(page, 'Saluda con la mano, ponte contento y luego vete a tu escritorio.');
    console.log('Respuesta 3:', r3.text, '\nHerramientas:', JSON.stringify(r3.tools));
    const n3 = r3.tools.map((t) => t.name);
    expect(n3).toContain('gesto');
    expect(n3).toContain('cambiar_escena');
    expect(await mark(page, (m) => m.scene)).toBe('escritorio');
    await page.screenshot({ path: `${SHOTS}/h3-respuesta-3.png` });

    expect(errors).toEqual([]);
  });
});
