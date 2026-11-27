import { test, expect, chromium, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { login, watchErrors, SHOTS } from './helpers';

const mark = <T>(page: Page, fn: (m: Window['__mark']) => T) =>
  page.evaluate(`(${fn.toString()})(window.__mark)`) as Promise<T>;

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** WAV con una frase de la TTS seguida de mucho silencio (el micrófono falso repite el archivo). */
async function phraseWav(page: Page, texto: string, silenceAfter: number): Promise<Buffer> {
  const b64 = await page.evaluate(
    async ([t, after]) => {
      const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: t }) });
      const ctx = new AudioContext();
      const buf = await ctx.decodeAudioData(await r.arrayBuffer());
      const data = buf.getChannelData(0);
      const rate = buf.sampleRate;
      const pre = Math.round(rate * 1.0);
      const n = pre + data.length + Math.round(rate * (after as number));
      const out = new DataView(new ArrayBuffer(44 + n * 2));
      const w = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
      out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
      out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
      w(36, 'data'); out.setUint32(40, n * 2, true);
      for (let i = 0; i < data.length; i++) out.setInt16(44 + (pre + i) * 2, Math.max(-1, Math.min(1, data[i])) * 0x7fff, true);
      let bin = '';
      const bytes = new Uint8Array(out.buffer);
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    },
    [texto, silenceAfter] as const,
  );
  return Buffer.from(b64, 'base64');
}

test.describe('Hito 8: naturalidad, estudio de investigación y conversación fluida', () => {
  test('lenguaje corporal: piensa mientras espera y gesticula al hablar', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await login(page);
    await page.locator('#texto').fill('Cuéntame en tres o cuatro frases por qué el cielo es azul.');
    await page.locator('#enviar').click();
    await expect.poll(() => mark(page, (m) => m.behavior.mode)).toBe('pensando');

    // mientras habla: muestrear brazos, cabeza y cejas
    const arms: number[] = [];
    const heads: number[] = [];
    let shots = 0;
    const t0 = Date.now();
    while (Date.now() - t0 < 80_000) {
      const s = await mark(page, (m) => ({ mode: m.behavior.mode, busy: m.busy, p: m.pose }));
      if (s.mode === 'pensando' && shots === 0) {
        await page.waitForTimeout(1500);
        await page.locator('#stage').screenshot({ path: `${SHOTS}/h8-pensando.png` });
        shots++;
      }
      if (s.mode === 'hablando') {
        arms.push(s.p.armR_sh + s.p.armL_sh + s.p.armR_el + s.p.armL_el);
        heads.push(s.p.headY);
        if (shots < 4 && arms.length % 25 === 5) {
          await page.locator('#stage').screenshot({ path: `${SHOTS}/h8-hablando-${shots}.png` });
          shots++;
        }
      }
      if (!s.busy && arms.length) break;
      await page.waitForTimeout(60);
    }
    const stats = await mark(page, (m) => m.behavior.stats);
    console.log('Comportamiento:', stats, 'muestras:', arms.length);
    expect(stats.gestures).toBeGreaterThanOrEqual(3);
    expect(stats.nods).toBeGreaterThanOrEqual(2);
    expect(Math.max(...arms) - Math.min(...arms)).toBeGreaterThan(40); // las manos se mueven
    expect(Math.max(...heads) - Math.min(...heads)).toBeGreaterThan(2); // cabecea
    expect(errors).toEqual([]);
  });

  test('audio bloqueado (como en iOS): no se cuelga, avisa y un toque lo recupera', async ({ page }) => {
    test.setTimeout(120_000);
    await login(page);
    // simula el estado "interrupted" de iOS: el contexto se suspende y resume() no hace nada
    await page.evaluate(async () => {
      const ctx = window.__mark.audio();
      await ctx.suspend();
      const real = ctx.resume.bind(ctx);
      (window as unknown as { __realResume: () => Promise<void> }).__realResume = real;
      ctx.resume = () => Promise.resolve();
    });
    await page.locator('#texto').fill('Dime hola en una frase corta.');
    await page.locator('#enviar').click();
    await expect(page.locator('#audio-aviso')).toBeVisible({ timeout: 60_000 });
    await page.screenshot({ path: `${SHOTS}/h8-audio-bloqueado.png` });
    // no se queda colgado: termina la respuesta con subtítulos
    await expect.poll(() => mark(page, (m) => m.replies.length), { timeout: 60_000 }).toBe(1);
    expect(await mark(page, (m) => m.speaker.stats.blocked)).toBeGreaterThan(0);
    // el toque en el aviso reactiva el audio y Mark vuelve a sonar
    await page.evaluate(() => {
      const ctx = window.__mark.audio();
      ctx.resume = (window as unknown as { __realResume: () => Promise<void> }).__realResume;
    });
    await page.locator('#audio-aviso').click();
    await expect(page.locator('#audio-aviso')).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.__mark.audio().state)).toBe('running');
    const played = await mark(page, (m) => m.speaker.stats.played);
    await page.locator('#texto').fill('Dime adiós en una frase corta.');
    await page.locator('#enviar').click();
    await expect.poll(() => mark(page, (m) => m.replies.length), { timeout: 60_000 }).toBe(2);
    expect(await mark(page, (m) => m.speaker.stats.played)).toBeGreaterThan(played);
  });

  test('interrumpir a Mark pulsando el micrófono mientras habla', async ({ page }) => {
    test.setTimeout(120_000);
    await login(page);
    await page.locator('#texto').fill('Cuéntame un cuento de unas seis frases sobre un dragón.');
    await page.locator('#enviar').click();
    await expect.poll(() => mark(page, (m) => m.state), { timeout: 60_000 }).toBe('hablando');
    await page.waitForTimeout(800);
    const box = (await page.locator('#microfono').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect.poll(() => mark(page, (m) => m.replies.length), { timeout: 10_000 }).toBe(1);
    expect(await mark(page, (m) => m.replies[0].interrupted)).toBe(true);
    expect(await mark(page, (m) => m.state)).not.toBe('hablando');
    await page.mouse.up();
  });

  test('modo conversación: escucha sin pulsar, responde y vuelve a escuchar', async ({ page }) => {
    test.setTimeout(180_000);
    await login(page);
    const wav = await phraseWav(page, 'Hola Mark, enséñame tres estrellas.', 40);
    const wavPath = path.join(os.tmpdir(), `mark-hf-${Date.now()}.wav`);
    fs.writeFileSync(wavPath, wav);
    const browser = await chromium.launch({
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wavPath}`],
    });
    try {
      const ctx = await browser.newContext({
        baseURL: test.info().project.use.baseURL,
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        permissions: ['microphone'],
      });
      const p = await ctx.newPage();
      const errors = watchErrors(p);
      await login(p);
      await p.evaluate(() => {
        const w = window as unknown as { __hf: string[] };
        w.__hf = [];
        let last = '';
        setInterval(() => {
          const s = window.__mark.handsFree.state;
          if (s !== last) w.__hf.push((last = s));
        }, 30);
      });
      await p.locator('#conversar').click();
      await expect(p.locator('#conversar')).toHaveClass(/activo/);
      await p.screenshot({ path: `${SHOTS}/h8-conversacion-escuchando.png` });

      // sin tocar nada: detecta la frase, la envía y Mark responde
      await expect.poll(() => mark(p, (m) => m.replies.length), { timeout: 90_000 }).toBeGreaterThanOrEqual(1);
      const reply = await mark(p, (m) => m.replies[0]);
      console.log('Manos libres:', reply.user, '→', reply.text);
      expect(norm(reply.user)).toContain('estrellas');
      expect((await mark(p, (m) => m.objects)).filter((o) => o === 'estrella').length).toBeGreaterThanOrEqual(3);
      // tras responder vuelve a escuchar solo
      await expect.poll(() => mark(p, (m) => m.handsFree.state), { timeout: 15_000 }).toMatch(/escuchando|oyendo/);
      const states = await p.evaluate(() => (window as unknown as { __hf: string[] }).__hf);
      console.log('Estados manos libres:', states.join(' → '));
      // mientras Mark pensaba y hablaba, el micrófono estaba suelto
      expect(states).toEqual(expect.arrayContaining(['escuchando', 'oyendo', 'enviando', 'en-pausa']));
      expect(states.indexOf('en-pausa', states.indexOf('enviando'))).toBeGreaterThan(states.indexOf('enviando'));

      await p.locator('#conversar').click();
      await expect(p.locator('#conversar')).not.toHaveClass(/activo/);
      expect(await mark(p, (m) => m.handsFree.state)).toBe('apagado');
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
      fs.rmSync(wavPath, { force: true });
    }
  });
});
