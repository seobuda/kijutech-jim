import { test, expect, chromium, type Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { conversor } from '../src/chat/pcm';
import { empiezaBien } from '../server/voz-realtime.js';
import { abreBandeja, BASE, entraEnte, persona, watchErrors, type Persona } from './helpers';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Una frase con la voz del ente, en PCM a 24 kHz. */
async function dicha(p: Persona, texto: string): Promise<Buffer> {
  const r = await p.pide('/api/tts', { texto });
  const b = Buffer.from(await r.arrayBuffer());
  expect(r.headers.get('content-type')).toContain('audio/wav');
  return b.subarray(44);
}
const calla = (s: number) => Buffer.alloc(Math.round(s * 24000) * 2);
function comoWav(pcm: Buffer): string {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  const f = path.join(os.tmpdir(), `ente-voz-${process.pid}-${Date.now()}.wav`);
  fs.writeFileSync(f, Buffer.concat([h, pcm]));
  return f;
}
/** Abre el ente con un micrófono que «dice» ese audio y activa el modo conversación. */
async function conversa(pcm: Buffer, antes: (p: Page) => Promise<void>, prueba: (p: Page, errores: string[]) => Promise<void>) {
  const wav = comoWav(pcm);
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`] });
  try {
    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['microphone'] });
    const p = await ctx.newPage();
    const errores = watchErrors(p);
    // cuándo empieza a sonar la voz
    await p.addInitScript(() => {
      const w = window as unknown as { __suena: number[] };
      w.__suena = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (cuando?: number, ...r: number[]) {
        if ((this.buffer?.duration ?? 0) > 0.1) w.__suena.push(performance.now());
        return start.call(this, cuando, ...r);
      };
    });
    await antes(p);
    await entraEnte(p);
    await abreBandeja(p);
    await p.locator('#conversar').click();
    await prueba(p, errores);
  } finally {
    await browser.close();
    fs.rmSync(wav, { force: true });
  }
}
/** Segundos desde que calla la persona hasta que se oye al ente. */
const espera = async (p: Page) => {
  const oyo = await p.evaluate(() => (window.__ente.handsFree as unknown as { lastVoice: number }).lastVoice);
  await expect.poll(() => p.evaluate((t) => (window as unknown as { __suena: number[] }).__suena.find((x) => x > t) ?? 0, oyo), { timeout: 30_000 }).toBeGreaterThan(0);
  const suena = await p.evaluate((t) => (window as unknown as { __suena: number[] }).__suena.find((x) => x > t)!, oyo);
  return (suena - oyo) / 1000;
};

test.describe('Hito 27: voz rápida', () => {
  test('el audio troceado suena igual que entero, y se nota enseguida si no lee el texto', () => {
    const n = 24000;
    const pcm = new Uint8Array(n * 2);
    const v = new DataView(pcm.buffer);
    for (let i = 0; i < n; i++) v.setInt16(i * 2, Math.sin((i * 2 * Math.PI * 220) / 24000) * 20000, true);
    for (const rate of [48000, 44100, 24000]) {
      const c = conversor(rate);
      const sale: number[] = [];
      for (let o = 0, k = 0; o < pcm.length; k++) {
        const t = [1, 333, 4097, 2, 960][k % 5]; // también parte muestras por la mitad
        sale.push(...c(pcm.slice(o, o + t)));
        o += t;
      }
      expect(Math.abs(sale.length - rate)).toBeLessThan(4);
      let peor = 0;
      for (let i = 0; i < sale.length; i++) peor = Math.max(peor, Math.abs(sale[i] - Math.sin((i * 2 * Math.PI * 220) / rate) * (20000 / 32768)));
      expect(peor, `${rate}`).toBeLessThan(0.002);
    }
    expect(empiezaBien('Hola, me alegro de verte.', 'Ho')).toBe(null);
    expect(empiezaBien('Hola, me alegro de verte.', 'Hola, me alegro ')).toBe(true);
    expect(empiezaBien('¿Cómo estás hoy?', 'Muy bien, ')).toBe(false);
    expect(empiezaBien('Son 7 planetas', 'Son siete ')).toBe(true);
  });

  test('la voz sale según se genera; el oído no se abre desde fuera ni sin entrar', async () => {
    const p = await persona();
    const texto = 'El sistema solar tiene ocho planetas, y el más grande de todos es Júpiter, que es enorme.';
    await dicha(p, 'Hola.'); // conexión ya abierta
    const t = Date.now();
    const r = await p.pide('/api/tts', { texto, directo: true });
    expect(r.headers.get('content-type')).toBe('audio/pcm;rate=24000');
    let primero = 0;
    let bytes = 0;
    for await (const b of r.body as unknown as AsyncIterable<Uint8Array>) {
      primero ||= Date.now() - t;
      bytes += b.length;
    }
    console.log('primer sonido', primero, 'ms; entera', Date.now() - t, 'ms');
    expect(primero).toBeLessThan(Date.now() - t);
    expect(bytes / 48000).toBeGreaterThan(3);

    const intenta = (o: WebSocket.ClientOptions, ruta = '/api/oido') =>
      new Promise<number>((ok) => {
        const w = new WebSocket(BASE.replace('http', 'ws') + ruta, o);
        w.on('unexpected-response', (_q, x) => (ok(x.statusCode!), w.terminate()));
        w.on('open', () => (ok(101), w.close()));
        w.on('error', () => undefined);
      });
    const headers = { cookie: p.cookie };
    expect(await intenta({ origin: BASE })).toBe(401);
    expect(await intenta({ origin: 'https://otra.example', headers })).toBe(403);
    expect(await intenta({ headers })).toBe(403);
    expect(await intenta({ origin: BASE, headers }, '/api/otra')).toBe(404);
    expect(await intenta({ origin: BASE, headers })).toBe(101);
  });

  test('conversación: una pausa a media frase no la corta, y contesta antes', async () => {
    test.setTimeout(90_000);
    const p = await persona();
    const [a, b] = await Promise.all([dicha(p, 'Hola, quiero que'), dicha(p, 'te conviertas en una estrella.')]);
    await conversa(Buffer.concat([calla(2.5), a, calla(0.9), b, calla(40)]), async () => undefined, async (page, errores) => {
      await expect.poll(() => ente(page, (e) => e.replies.length + (e.talk.busy ? 1 : 0)), { timeout: 40_000 }).toBeGreaterThan(0);
      const s = await espera(page);
      await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 40_000 }).toBeGreaterThan(0);
      const r = await ente(page, (e) => ({ dijo: e.replies[0].user, tools: e.replies[0].tools.map((t) => t.name), oido: e.oido.stats, voz: e.speaker.stats }));
      console.log('espera', s.toFixed(1), 's', JSON.stringify(r));
      expect(norm(r.dijo)).toContain('quiero que');
      expect(norm(r.dijo)).toContain('estrella');
      expect(r.oido.respaldo).toBe(0);
      expect(r.voz.failed).toBe(0);
      expect(r.voz.maxLevel).toBeGreaterThan(0.2);
      expect(errores).toEqual([]);
    });
  });

  test('si la vía rápida falla, oye igual con la grabación', async () => {
    test.setTimeout(90_000);
    const p = await persona();
    const a = await dicha(p, 'Hola, conviértete en un gato, por favor.');
    await conversa(Buffer.concat([calla(2.5), a, calla(40)]), (page) => page.routeWebSocket(/api\/oido/, (ws) => ws.close()), async (page) => {
      await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 50_000 }).toBeGreaterThan(0);
      const r = await ente(page, (e) => ({ dijo: e.replies[0].user, oido: e.oido.stats }));
      expect(norm(r.dijo)).toContain('gato');
      expect(r.oido.respaldo).toBe(1);
    });
  });
});
