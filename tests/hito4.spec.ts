import { test, expect, type Page } from '@playwright/test';
import { abreBandeja, entraEnte, watchErrors, SHOTS } from './helpers';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;

test.describe('Hito 4: voz de salida', () => {
  test('/api/tts exige haber entrado', async ({ request }) => {
    const r = await request.post('/api/tts', { data: { texto: 'hola' } });
    expect(r.status()).toBe(401);
  });

  test('/api/tts devuelve audio real (OpenAI)', async ({ page }) => {
    await entraEnte(page);
    const res = await page.evaluate(async () => {
      const r = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto: 'Hola, soy el Ente.' }),
      });
      const buf = await r.arrayBuffer();
      const ctx = new AudioContext();
      const audio = await ctx.decodeAudioData(buf.slice(0));
      return { status: r.status, type: r.headers.get('content-type'), bytes: buf.byteLength, seconds: audio.duration };
    });
    console.log('TTS:', res);
    expect(res.status).toBe(200);
    expect(res.type).toContain('audio/wav'); // voz nueva (Realtime API); mp3 sería el respaldo antiguo
    expect(res.bytes).toBeGreaterThan(2000);
    expect(res.seconds).toBeGreaterThan(0.5);
  });

  test('el ente habla y su cuerpo late con el volumen; el silencio funciona', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await entraEnte(page);
    await abreBandeja(page);
    await page.locator('#texto').fill('Preséntate en dos frases cortas, por favor.');
    await page.locator('#enviar').click();

    // muestrear la boca mientras habla
    const mouth: number[] = [];
    let shot = false;
    const start = Date.now();
    while (Date.now() - start < 60_000) {
      const s = await ente(page, (m) => ({ open: m.entity.mouthLevel, state: m.mode, busy: m.busy, played: m.speaker.stats.played }));
      if (s.state === 'hablando' && s.played > 0) {
        mouth.push(s.open);
        if (!shot && s.open > 0.35) {
          shot = true;
          await page.locator('#stage').screenshot({ path: `${SHOTS}/h4-hablando-boca-abierta.png` });
        }
      }
      if (!s.busy && s.played > 0) break;
      await page.waitForTimeout(40);
    }
    const stats = await ente(page, (m) => m.speaker.stats);
    console.log('Voz:', stats, 'muestras:', mouth.length, 'boca máx:', Math.max(...mouth).toFixed(2), 'mín:', Math.min(...mouth).toFixed(2));
    expect(stats.played).toBeGreaterThanOrEqual(1);
    expect(stats.failed).toBe(0);
    expect(stats.maxLevel).toBeGreaterThan(0.2);
    expect(Math.max(...mouth)).toBeGreaterThan(0.35);
    // la boca se abre y se cierra (la expresión puede dejarla algo entreabierta)
    expect(Math.max(...mouth) - Math.min(...mouth)).toBeGreaterThan(0.3);
    const closedish = mouth.filter((v) => v < Math.min(...mouth) + 0.15).length / mouth.length;
    expect(closedish).toBeGreaterThan(0.1);
    await expect.poll(() => ente(page, (m) => m.busy), { timeout: 30_000 }).toBe(false);
    expect(await ente(page, (m) => m.entity.mouthLevel)).toBeLessThan(0.35);

    // silencio: responde por texto sin reproducir audio
    await abreBandeja(page);
    await page.locator('#silencio').click();
    await expect(page.locator('#silencio')).toHaveText('Sin voz');
    const played = stats.played;
    await abreBandeja(page);
    await page.locator('#texto').fill('Dime solo: vale.');
    await page.locator('#enviar').click();
    await expect.poll(() => ente(page, (m) => m.replies.length), { timeout: 60_000 }).toBe(2);
    expect(await ente(page, (m) => m.speaker.stats.played)).toBe(played);
    // el silencio se recuerda al recargar
    await page.reload();
    await expect(page.locator('#silencio')).toHaveText('Sin voz');
    expect(errors).toEqual([]);
  });
});
