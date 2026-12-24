import { test, expect, chromium, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { abreBandeja, entraEnte, watchErrors, SHOTS } from './helpers';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Pide un audio a /api/tts y lo devuelve como WAV (base64) para usarlo como micrófono falso. */
async function ttsAsWav(page: Page, texto: string): Promise<{ wav: Buffer; seconds: number }> {
  const res = await page.evaluate(async (t) => {
    const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: t }) });
    const ctx = new AudioContext();
    const buf = await ctx.decodeAudioData(await r.arrayBuffer());
    const data = buf.getChannelData(0);
    const rate = buf.sampleRate;
    // 0,4 s de silencio al principio y al final
    const pad = Math.round(rate * 0.4);
    const n = data.length + pad * 2;
    const out = new DataView(new ArrayBuffer(44 + n * 2));
    const w = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
    w(36, 'data'); out.setUint32(40, n * 2, true);
    for (let i = 0; i < data.length; i++) out.setInt16(44 + (pad + i) * 2, Math.max(-1, Math.min(1, data[i])) * 0x7fff, true);
    let bin = '';
    const bytes = new Uint8Array(out.buffer);
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { b64: btoa(bin), seconds: n / rate };
  }, texto);
  return { wav: Buffer.from(res.b64, 'base64'), seconds: res.seconds };
}

test.describe('Hito 5: voz de entrada con pulsar para hablar', () => {
  test('/api/stt exige haber entrado y rechaza formatos desconocidos', async ({ page, request }) => {
    const r = await request.post('/api/stt', { headers: { 'Content-Type': 'audio/webm' }, data: Buffer.alloc(2000) });
    expect(r.status()).toBe(401);
    await entraEnte(page);
    const status = await page.evaluate(() =>
      fetch('/api/stt', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'x'.repeat(2000) }).then((r) => r.status),
    );
    expect(status).toBe(415);
  });

  test('TTS → STT con llamadas reales (audio de /api/tts como entrada)', async ({ page }) => {
    await entraEnte(page);
    const frase = 'Hola, ¿cuántas estrellas hay en el cielo?';
    const out = await page.evaluate(async (t) => {
      const a = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: t }) });
      const audio = await a.blob();
      const s = await fetch('/api/stt', { method: 'POST', headers: { 'Content-Type': audio.type }, body: audio });
      return { status: s.status, body: await s.json() };
    }, frase);
    console.log('STT:', out);
    expect(out.status).toBe(200);
    expect(norm(out.body.texto)).toContain('cuantas estrellas hay en el cielo');
  });

  test('STT acepta el formato de iOS Safari (audio/mp4 con AAC)', async ({ page }) => {
    const require_ = (await import('node:module')).createRequire(import.meta.url);
    let ffmpeg: string | null = null;
    try {
      ffmpeg = require_('ffmpeg-static') as string;
    } catch {
      /* no instalado */
    }
    test.skip(!ffmpeg || !fs.existsSync(ffmpeg), 'ffmpeg-static no disponible para generar audio/mp4');
    await entraEnte(page);
    const mp3 = await (await page.request.post('/api/tts', { data: { texto: 'Me gustan mucho las pelotas de colores.' } })).body();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ente-ios-'));
    const { execFileSync } = await import('node:child_process');
    fs.writeFileSync(path.join(dir, 'in.mp3'), mp3);
    // mismo contenedor y códec que graba MediaRecorder en iOS Safari
    execFileSync(ffmpeg!, ['-loglevel', 'error', '-i', path.join(dir, 'in.mp3'), '-c:a', 'aac', '-b:a', '64k', '-f', 'mp4', path.join(dir, 'out.mp4')]);
    const mp4 = fs.readFileSync(path.join(dir, 'out.mp4'));
    fs.rmSync(dir, { recursive: true, force: true });
    const r = await page.request.post('/api/stt', { headers: { 'Content-Type': 'audio/mp4' }, data: mp4 });
    const body = await r.json();
    console.log('STT (audio/mp4):', body);
    expect(r.status()).toBe(200);
    expect(norm(body.texto)).toContain('pelotas de colores');
  });

  test('circuito completo: micrófono (falso) → STT → Claude → voz', async ({ page }) => {
    test.setTimeout(180_000);
    await entraEnte(page);
    const { wav, seconds } = await ttsAsWav(page, 'Hola, conviértete en un gato, por favor.');
    const wavPath = path.join(os.tmpdir(), `ente-mic-${Date.now()}.wav`);
    fs.writeFileSync(wavPath, wav);

    // navegador con micrófono falso que "dice" la frase generada por TTS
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
      await entraEnte(p);
      const btn = p.locator('#microfono');
      await expect(btn).toBeEnabled();
      const box = (await btn.boundingBox())!;
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

      // mantener pulsado mientras "habla"
      await p.mouse.down();
      await expect(btn).toHaveClass(/grabando/);
      await expect(p.locator('#subtitulo')).toHaveText(/Te escucho/);
      await p.screenshot({ path: `${SHOTS}/h5-grabando.png` });
      await p.waitForTimeout(seconds * 1000 + 300);
      await p.mouse.up();

      await expect.poll(() => ente(p, (m) => m.replies.length), { timeout: 90_000 }).toBe(1);
      const stats = await ente(p, (m) => m.mic.stats);
      const reply = await ente(p, (m) => m.replies[0]);
      console.log('Micrófono:', stats, '\nRespuesta:', reply.text, JSON.stringify(reply.tools));
      expect(stats.lastMime).toBe('audio/webm');
      expect(norm(stats.lastText)).toContain('gato');
      expect(reply.user).toBe(stats.lastText);
      await expect(p.locator('#tu')).toContainText('gato');
      expect(reply.tools.map((t) => t.name)).toContain('transformarse');
      expect(await ente(p, (m) => m.speaker.stats.played)).toBeGreaterThan(0);
      await p.screenshot({ path: `${SHOTS}/h5-respuesta.png` });

      // toque corto: empieza a grabar y un segundo toque termina
      await abreBandeja(p);
      await p.locator('#silencio').click(); // silencio para ir rápido
      await expect(btn).toBeEnabled({ timeout: 30_000 });
      const box2 = (await btn.boundingBox())!; // con la bandeja abierta, el botón está más arriba
      await p.mouse.move(box2.x + box2.width / 2, box2.y + box2.height / 2);
      await p.mouse.down();
      await p.mouse.up();
      await p.waitForTimeout(600);
      await expect(btn).toHaveClass(/grabando/); // sigue grabando tras soltar
      await p.waitForTimeout(seconds * 1000);
      await p.mouse.down();
      await p.mouse.up();
      await expect.poll(() => ente(p, (m) => m.mic.stats.recordings), { timeout: 30_000 }).toBe(2);
      await expect.poll(() => ente(p, (m) => m.replies.length), { timeout: 90_000 }).toBe(2);
      expect(norm(await ente(p, (m) => m.mic.stats.lastText))).toContain('gato');
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
      fs.rmSync(wavPath, { force: true });
    }
  });
});
