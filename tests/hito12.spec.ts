import { test, expect, chromium, type Page } from '@playwright/test';
import { TEST_PIN } from '../playwright.config';
import { abreBandeja, watchErrors, SHOTS } from './helpers';
import { sanitizeSvg } from '../server/ente.js';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;

async function loginEnte(page: Page, path = '/ente/debug') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
}

/** Toques sintéticos sobre el escenario (pointer events, con varios dedos si hace falta). */
async function pointer(page: Page, type: string, x: number, y: number, id = 1) {
  await page.evaluate(
    ([type, x, y, id]) => {
      const stage = document.getElementById('stage')!;
      const r = stage.getBoundingClientRect();
      stage.dispatchEvent(new PointerEvent(type as string, { bubbles: true, pointerId: id as number, pointerType: 'touch', clientX: r.left + (x as number), clientY: r.top + (y as number) }));
    },
    [type, x, y, id] as const,
  );
}

const ROCKET = sanitizeSvg(
  '<svg viewBox="0 0 100 100"><path d="M50 8 C65 25 66 55 60 72 L40 72 C34 55 35 25 50 8 Z"/><circle cx="50" cy="38" r="7"/><path d="M40 60 L28 80 L40 74"/><path d="M60 60 L72 80 L60 74"/><path d="M45 78 L50 94 L55 78"/></svg>',
);

test.describe('Hito 12: interactividad e inteligencia', () => {
  test('el SVG de dibujar se sanea (sin scripts, eventos ni enlaces)', () => {
    const out = sanitizeSvg('<svg viewBox="0 0 200 100"><script>alert(1)</script><rect x="1" onload="x()" width="9" height="9"/><a href="javascript:x"><circle r="3" fill="url(#x)"/></a><text>Hola <b>mundo</b></text>');
    expect(out).not.toMatch(/script|onload|href|url\(|<a|<b/);
    expect(out).toContain('viewBox="0 0 200 100"');
    expect(out).toContain('<rect x="1" width="9" height="9"/>');
    expect(out).toContain('<text>Hola mundo</text>');
    expect(() => sanitizeSvg('<svg><foo/></svg>')).toThrow();
  });

  test('dibuja un SVG con sus glifos', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(async (svg) => {
      if (!(await window.__ente.loadSvg(svg))) throw new Error('no carga');
      await window.__ente.talk.shape({ kind: 'dibujo', svg });
    }, ROCKET);
    await page.waitForTimeout(1500);
    expect(await ente(page, (e) => e.shape)).toBe('dibujo');
    expect(await ente(page, (e) => e.stats.active)).toBeGreaterThan(150);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-dibujo-cohete.png` });
    expect(errors).toEqual([]);
  });

  test('tocarlo: doble toque salta, acariciar ronronea, pellizcar cambia el tamaño', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.waitForTimeout(800);
    const c = await ente(page, (e) => e.entity.center);
    // doble toque
    for (let i = 0; i < 2; i++) {
      await pointer(page, 'pointerdown', c.x, c.y);
      await pointer(page, 'pointerup', c.x, c.y);
      await page.waitForTimeout(120);
    }
    expect(await ente(page, (e) => e.stats.jumps)).toBe(1);
    await page.waitForTimeout(90);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-salto.png` });
    // acariciar: el dedo recorre el cuerpo varias veces
    await page.waitForTimeout(500);
    await pointer(page, 'pointerdown', c.x - 60, c.y);
    for (let i = 0; i < 30; i++) await pointer(page, 'pointermove', c.x + (i % 2 ? 60 : -60), c.y + (i % 5) * 4);
    expect(await ente(page, (e) => e.stats.pets)).toBeGreaterThanOrEqual(1);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-caricia.png` });
    await pointer(page, 'pointerup', c.x, c.y);
    // pellizcar hacia fuera: se infla
    await pointer(page, 'pointerdown', c.x - 30, c.y, 11);
    await pointer(page, 'pointerdown', c.x + 30, c.y, 12);
    await pointer(page, 'pointermove', c.x + 75, c.y, 12);
    await page.waitForTimeout(500);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-pellizco.png` });
    await pointer(page, 'pointerup', c.x + 75, c.y, 12);
    await pointer(page, 'pointerup', c.x - 30, c.y, 11);
    const sfx = await ente(page, (e) => e.sfx);
    console.log('Sonidos:', sfx);
    expect(sfx.played).toBeGreaterThanOrEqual(3);
    expect(errors).toEqual([]);
  });

  test('quitar objetos tocándolos y tachar la lista', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => window.__ente.talk.shape({ kind: 'objetos', emoji: '🍎', cantidad: 3 }));
    await page.waitForTimeout(1200);
    const c = await ente(page, (e) => e.entity.center);
    await pointer(page, 'pointerdown', c.x, c.y);
    await pointer(page, 'pointerup', c.x, c.y);
    await expect.poll(() => page.evaluate(() => (window.__ente.entity.shape.spec as { cantidad?: number }).cantidad)).toBe(2);
    await page.waitForTimeout(1000);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-quedan-2.png` });
    // lista: tachar todos los puntos con el dedo
    await page.evaluate(async () => {
      await window.__ente.talk.shape({ kind: 'lista' });
      window.__ente.panelCtl.showList(['Llamar a Ana', 'Enviar la factura', 'Preparar la propuesta'], 'Hoy');
    });
    await page.waitForTimeout(1500);
    const items = page.locator('#ente-panel li');
    await items.nth(0).click();
    await items.nth(2).click();
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-lista-tachada.png` });
    await items.nth(1).click();
    expect(await ente(page, (e) => e.done.sort())).toEqual([0, 1, 2]);
    expect(await ente(page, (e) => e.sfx.last)).toBe('fanfare');
    expect(errors).toEqual([]);
  });

  test('vida propia en reposo, baile y adivinar el emoji', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.waitForTimeout(600);
    await page.evaluate(() => window.__ente.lifeCtl.act('bostezo'));
    await page.waitForTimeout(800);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-bostezo.png` });
    await page.evaluate(() => window.__ente.lifeCtl.act('vuelta'));
    await page.waitForTimeout(500);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-vuelta.png` });
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.__ente.lifeCtl.act('jugar'));
    await page.waitForTimeout(1300);
    expect(await ente(page, (e) => e.shape)).toBe('emoji');
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-jugando.png` });
    await expect.poll(() => ente(page, (e) => e.shape), { timeout: 6000 }).toBe('orbe');
    const st = await ente(page, (e) => e.stats);
    expect(st.yawns).toBe(1);
    expect(st.spins).toBe(1);
    // baile (sin micrófono en esta prueba: baila a su ritmo)
    await page.evaluate(() => void window.__ente.ambientCtl.dance(3));
    await page.waitForTimeout(2000);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-baile.png` });
    await page.waitForTimeout(1500);
    const amb = await ente(page, (e) => e.ambient);
    console.log('Baile:', amb);
    expect(amb.on).toBe(false);
    expect(amb.ownBeats + amb.beats).toBeGreaterThanOrEqual(3);
    // adivinar: se forma poco a poco
    await page.evaluate(() => void window.__ente.entity.reveal({ kind: 'emoji', emoji: '🐙' }, 6));
    await page.waitForTimeout(700);
    const a1 = await ente(page, (e) => e.stats.active);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-adivina-1.png` });
    await page.waitForTimeout(3000);
    const a2 = await ente(page, (e) => e.stats.active);
    await page.waitForTimeout(3000);
    const a3 = await ente(page, (e) => e.stats.active);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-adivina-3.png` });
    console.log('Glifos al adivinar:', a1, a2, a3);
    expect(a1).toBeLessThan(a2);
    expect(a2).toBeLessThan(a3);
    expect(errors).toEqual([]);
  });

  test('gestos (simulados): ✌️ inicia un foco y 👍 alegra; el contexto lo refleja', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => window.__ente.faceTracker.simulate('Victory'));
    await expect.poll(() => ente(page, (e) => e.timer.running)).toBe(true);
    await page.waitForTimeout(1200);
    expect(await ente(page, (e) => e.shape)).toBe('reloj');
    await page.evaluate(() => window.__ente.faceTracker.simulate('Thumb_Up'));
    expect(await ente(page, (e) => e.sfx.last)).toBe('chime');
    const ctx = await ente(page, (e) => e.contextLine());
    console.log('Contexto:', ctx);
    expect(ctx).toMatch(/hora local \d\d:\d\d/);
    expect(ctx).toContain('temporizador "Foco": quedan 25 de 25 min');
    expect(ctx).toContain('último gesto: Thumb_Up');
    expect(errors).toEqual([]);
  });

  test('Claude dibuja y usa el contexto', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await loginEnte(page, '/ente');
    await page.evaluate(() => window.__ente.speaker.setMuted(true));
    const r1 = await page.evaluate(() => window.__ente.talk.send('Explícame con un dibujo de líneas cómo es una casa sencilla. Usa la herramienta dibujar.'));
    console.log('Respuesta dibujo:', r1.text, r1.tools.map((t) => t.name), r1.ms, 'ms');
    expect(r1.tools.map((t) => t.name)).toContain('dibujar');
    await page.waitForTimeout(1500);
    expect(await ente(page, (e) => e.shape)).toBe('dibujo');
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-claude-dibuja.png` });
    // contexto: un temporizador local que Claude no ha puesto
    await page.evaluate(() => window.__ente.faceTracker.simulate('Victory'));
    const r2 = await page.evaluate(() => window.__ente.talk.send('¿Cuántos minutos me quedan del foco? Contesta solo con el número en palabras o cifras.'));
    console.log('Respuesta contexto:', r2.text);
    expect(r2.text).toMatch(/25|veinticinco|24|veinticuatro/i);
    expect(errors).toEqual([]);
  });

  test('cámara: gestos con MediaPipe, foto para Claude y piedra-papel-tijera', async () => {
    test.setTimeout(180_000);
    const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
    try {
      const ctx = await browser.newContext({
        baseURL: test.info().project.use.baseURL,
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        permissions: ['camera', 'microphone'],
      });
      const p = await ctx.newPage();
      const errors = watchErrors(p);
      await loginEnte(p, '/ente');
      await p.evaluate(() => window.__ente.speaker.setMuted(true));
      await abreBandeja(p);
      await p.locator('#mirame').click();
      await expect(p.locator('#mirame')).toHaveClass(/activo/, { timeout: 60_000 });
      // el reconocedor de gestos se carga en segundo plano y analiza imágenes
      await expect.poll(() => ente(p, (e) => e.gestures.handFrames), { timeout: 60_000 }).toBeGreaterThan(3);
      console.log('Gestos:', await ente(p, (e) => e.gestures));
      // piedra, papel o tijera: la cámara falsa no tiene mano, así que no la ve
      const aviso = await p.evaluate(() => window.__ente.gameCtl.rps());
      console.log('PPT:', aviso);
      expect(aviso).toMatch(/no he podido ver la mano/);
      // foto: 📷 → disparar → Claude la ve
      await abreBandeja(p);
      await p.locator('#foto').click();
      await expect(p.locator('#ente-camara')).toBeVisible();
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${SHOTS}/h12-camara-foto.png` });
      await p.locator('#ente-camara .disparar').click();
      await expect(p.locator('#ente-camara')).toBeHidden();
      await expect.poll(() => ente(p, (e) => e.replies.length), { timeout: 60_000 }).toBeGreaterThanOrEqual(1);
      await expect.poll(() => ente(p, (e) => e.busy), { timeout: 60_000 }).toBe(false);
      const replies = await ente(p, (e) => e.replies);
      const last = replies[replies.length - 1];
      console.log('Foto → Claude:', last.text, last.tools.map((t) => t.name));
      expect(last.foto).toBe(true);
      expect(last.error).toBeUndefined();
      expect(last.text.length).toBeGreaterThan(5);
      await p.locator('#stage').screenshot({ path: `${SHOTS}/h12-tras-foto.png` });
      expect(errors.filter((x) => !/WebGL|GPU|gl_|XNNPACK|TensorFlow/i.test(x))).toEqual([]);
    } finally {
      await browser.close();
    }
  });
});

test.describe('Hito 12: mejoras del análisis de Fable', () => {
  test('historial deslizante: no se borra todo, empieza por un mensaje del usuario', async () => {
    const { trimHistory } = await import('../server/chat.js');
    const msgs: unknown[] = [];
    for (let i = 0; i < 70; i++) {
      msgs.push({ role: 'user', content: `hola ${i}` });
      msgs.push({ role: 'assistant', content: [{ type: 'tool_use', id: `t${i}`, name: 'x', input: {} }] });
      msgs.push({ role: 'user', content: [{ type: 'tool_result', tool_use_id: `t${i}`, content: 'ok' }] });
    }
    const out = trimHistory(msgs) as { role: string; content: unknown }[];
    expect(out.length).toBeLessThanOrEqual(30);
    expect(out[0]).toEqual({ role: 'user', content: 'hola 60' });
  });

  test('pantalla encendida en el foco, modo mesa, anuncio de forma y mirada al pensar', async ({ page }) => {
    await page.addInitScript(() => {
      const w = { requests: 0, releases: 0 };
      (window as unknown as { __wl: typeof w }).__wl = w;
      Object.defineProperty(navigator, 'wakeLock', {
        value: {
          request: async () => {
            w.requests++;
            const listeners: (() => void)[] = [];
            return {
              released: false,
              addEventListener: (_t: string, f: () => void) => listeners.push(f),
              release: async () => {
                w.releases++;
                listeners.forEach((f) => f());
              },
            };
          },
        },
      });
    });
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => {
      window.__ente.focusTimer.start(1, 'Prueba');
      void window.__ente.talk.shape({ kind: 'reloj' });
    });
    await expect.poll(() => page.evaluate(() => (window as unknown as { __wl: { requests: number } }).__wl.requests)).toBe(1);
    expect(await ente(page, (e) => e.anuncio)).toContain('reloj');
    // modo mesa tras 45 s sin actividad
    await page.waitForTimeout(47_000);
    const w = await ente(page, (e) => e.wake);
    expect(w.power).toBe('mesa');
    await page.waitForTimeout(1500);
    const fps = await ente(page, (e) => e.stats.fps);
    console.log('Modo mesa:', w, 'fps', fps);
    expect(fps).toBeLessThanOrEqual(17);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h12-modo-mesa.png` });
    await page.evaluate(() => window.__ente.focusTimer.cancel());
    expect(await page.evaluate(() => (window as unknown as { __wl: { releases: number } }).__wl.releases)).toBe(1);
    // al pensar, la mirada salta entre varios puntos
    await page.evaluate(() => window.__ente.talk.setMode('pensando'));
    const spots = new Set<string>();
    for (let i = 0; i < 16; i++) {
      const g = await ente(page, (e) => e.gaze);
      spots.add(`${Math.round(g.x * 4)},${Math.round(g.y * 4)}`);
      await page.waitForTimeout(220);
    }
    expect(spots.size).toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
  });

  test('Claude: ritual de foco (una pregunta) y despedida limpia', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await loginEnte(page, '/ente');
    await page.evaluate(() => window.__ente.speaker.setMuted(true));
    const r1 = await page.evaluate(() => window.__ente.talk.send('Voy a estar veinticinco minutos con el informe trimestral.'));
    console.log('Ritual 1:', r1.text, r1.tools.map((t) => t.name));
    expect((r1.text.match(/\?/g) ?? []).length).toBeLessThanOrEqual(1);
    if (!r1.tools.some((t) => t.name === 'temporizador')) {
      const r2 = await page.evaluate(() => window.__ente.talk.send('Si me atasco, llamo a Ana.'));
      console.log('Ritual 2:', r2.text, r2.tools);
      expect(r2.tools.map((t) => t.name)).toContain('temporizador');
    }
    await expect.poll(() => ente(page, (e) => e.timer.running)).toBe(true);
    console.log('Plan:', await ente(page, (e) => e.timer.info));
    const r3 = await page.evaluate(() => window.__ente.talk.send('Bueno, me voy ya, hasta mañana.'));
    console.log('Despedida:', r3.text);
    expect(r3.text).not.toMatch(/qu[eé]date|antes de irte|no te vayas|te echar[eé] de menos/i);
    expect(r3.text.length).toBeLessThan(200);
    const lat = await ente(page, (e) => e.latencias);
    console.log('Latencias (ms):', lat);
    expect(lat.length).toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});
