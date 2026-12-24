import { test, expect, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { TEST_PIN } from '../playwright.config';
import { abreBandeja, watchErrors, SHOTS } from './helpers';
import { recordClaude, recordTts, overBudget, allowRate, sessionUsage, globalUsage, recordFeature, LIMITS, _resetUsage } from '../server/usage.js';
import { trimHistory, withInterruption } from '../server/chat.js';
import { sessions, sweepSessions } from '../server/auth.js';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;

async function loginEnte(page: Page, path = '/ente') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
}

/** Un servidor aparte (otro puerto, otro PIN, otros límites) para probar bloqueos sin afectar al resto. */
async function startServer(port: number, env: Record<string, string>): Promise<ChildProcess> {
  const p = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(port), USO_REGISTRO: 'off', ...env }, stdio: 'ignore' });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`http://localhost:${port}/api/health`)).ok) return p;
    } catch {
      /* aún no */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  p.kill();
  throw new Error('no arrancó');
}

test.describe('Hito 13: producto', () => {
  test('uso: coste estimado, presupuesto diario, ritmo y métricas sin contenido', () => {
    _resetUsage();
    const s = { id: 'a', data: {} as Record<string, unknown> };
    // 100k tokens de entrada + 10k de salida + 2 búsquedas
    recordClaude(s, { input_tokens: 100_000, output_tokens: 10_000, server_tool_use: { web_search_requests: 2 } });
    const esperado = (100_000 * 0.1 + 10_000 * 0.5) / 1e6 + 2 * 0.01;
    expect(sessionUsage(s).usd).toBeCloseTo(esperado, 4);
    expect(overBudget(s)).toBeNull();
    recordTts(s, 1_000_000 / 15); // ~1 $ de voz
    expect(overBudget(s)).toBe('sesion');
    expect(sessionUsage(s).restante).toBe(0);
    // límite por minuto
    const r = { id: 'b', data: {} as Record<string, unknown> };
    let ok = 0;
    for (let i = 0; i < LIMITS.perMinute.chat + 5; i++) if (allowRate(r, 'chat')) ok++;
    expect(ok).toBe(LIMITS.perMinute.chat);
    recordFeature('herramienta:transformarse');
    recordFeature('herramienta:transformarse');
    const g = globalUsage();
    expect(g.funciones['herramienta:transformarse']).toBe(2);
    expect(g.sesiones).toBe(1);
    expect(JSON.stringify(g)).not.toMatch(/mensaje|texto/);
    _resetUsage();
  });

  test('historial: interrupción guardada, mensajes antiguos aligerados, sesiones barridas', () => {
    const user = { role: 'user', content: 'cuéntame un cuento' };
    const tool = { type: 'tool_use', id: 't1', name: 'transformar', input: { forma: 'dragón' } };
    const out = withInterruption([user], { blocks: [{ type: 'text', text: 'Había una vez' }, tool], text: ' un drag', ran: new Map() });
    expect(out).toHaveLength(3);
    expect(out[1].role).toBe('assistant');
    expect(out[1].content.map((b: { type: string }) => b.type)).toEqual(['text', 'tool_use', 'text']);
    expect(out[2].content[0]).toMatchObject({ type: 'tool_result', tool_use_id: 't1' });
    expect(out[2].content[1].text).toMatch(/interrumpido/);
    // sin nada dicho: alterna roles igualmente
    const vacio = withInterruption([user], { blocks: [], text: '', ran: null });
    expect(vacio.map((m: { role: string }) => m.role)).toEqual(['user', 'assistant', 'user']);

    // búsquedas y razonamiento de turnos antiguos se quitan; los recientes quedan intactos
    const heavy = {
      role: 'assistant',
      content: [
        { type: 'thinking', thinking: 'x', signature: 's' },
        { type: 'server_tool_use', id: 's1', name: 'web_search', input: {} },
        { type: 'web_search_tool_result', tool_use_id: 's1', content: [] },
        { type: 'text', text: 'Hoy llueve', citations: [{ url: 'u' }] },
      ],
    };
    const msgs = [{ role: 'user', content: 'tiempo' }, heavy];
    for (let i = 0; i < 6; i++) msgs.push({ role: 'user', content: `m${i}` }, { role: 'assistant', content: [{ type: 'text', text: 'ok' }] });
    const t = trimHistory(msgs);
    expect(t[1].content).toEqual([{ type: 'text', text: 'Hoy llueve' }]);
    expect(trimHistory(msgs.slice(0, 2))[1]).toBe(heavy);

    // sesiones caducadas fuera
    sessions.set('vieja', { id: 'vieja', created: Date.now() - 8 * 86_400_000, data: {} });
    sessions.set('nueva', { id: 'nueva', created: Date.now(), data: {} });
    sweepSessions();
    expect(sessions.has('vieja')).toBe(false);
    expect(sessions.has('nueva')).toBe(true);
    sessions.delete('nueva');
  });

  test('servidor: cabeceras de seguridad, salud, cuerpos pequeños, privacidad y PWA', async ({ request }) => {
    const h = await request.get('/api/health');
    expect(h.ok()).toBe(true);
    expect(await h.json()).toMatchObject({ ok: true, claude: true, voz: true, pin: true });
    const page = await request.get('/ente');
    const hd = page.headers();
    expect(hd['content-security-policy']).toContain("default-src 'self'");
    expect(hd['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(hd['permissions-policy']).toContain('camera=(self)');
    expect(hd['x-content-type-options']).toBe('nosniff');
    expect(hd['cache-control']).toBe('no-cache');
    // un cuerpo enorme sin PIN se rechaza antes de leerlo entero
    const big = await request.post('/api/login', { data: { pin: 'x'.repeat(40_000) } });
    expect(big.status()).toBe(413);
    // el panel del dueño no existe sin su token
    expect((await request.get('/api/admin/uso')).status()).toBe(404);
    // privacidad
    const priv = await request.get('/privacidad');
    expect(priv.ok()).toBe(true);
    const txt = await priv.text();
    expect(txt).toContain('Solo guardamos tus conversaciones si nos dices que sí');
    expect(txt).toContain('024');
    // PWA
    const man = await (await request.get('/ente.webmanifest')).json();
    expect(man).toMatchObject({ start_url: '/ente', display: 'standalone', background_color: '#000000' });
    expect((await request.get('/ente-512.png')).ok()).toBe(true);
    const sw = await request.get('/sw.js');
    expect(sw.ok()).toBe(true);
    expect(sw.headers()['cache-control']).toBe('no-cache');
    expect(await sw.text()).toContain("startsWith('/api/')");
    // los assets con hash se cachean un año
    const html = await page.text();
    const asset = html.match(/\/assets\/[^"]+\.js/)![0];
    expect((await request.get(asset)).headers()['cache-control']).toContain('immutable');
  });

  test('PIN: X-Forwarded-For no salta el bloqueo; límite por minuto; admin con token', async () => {
    const port = 3197;
    const srv = await startServer(port, { APP_PIN: '7777', RATE_CHAT_MIN: '2', ADMIN_TOKEN: 'token-de-prueba-123' });
    try {
      const base = `http://localhost:${port}`;
      // como llega por el túnel: la IP que inventa el cliente va delante y Cloudflare añade la real al final
      const tryPin = (pin: string, fake: string, real = '203.0.113.5') =>
        fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `${fake}, ${real}` }, body: JSON.stringify({ pin }) });
      const codes: number[] = [];
      for (let i = 0; i < 7; i++) codes.push((await tryPin('0000', `10.0.0.${i}`)).status);
      expect(codes.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
      expect(codes[5]).toBe(429); // cambiar la IP inventada no sirve
      // ataque repartido entre muchas IP reales: a los 30 fallos en 10 min se cierra para todos
      for (let i = 0; i < 25; i++) expect((await tryPin('0000', 'x', `198.51.100.${i}`)).status).toBe(401);
      expect((await tryPin('7777', 'x', '192.0.2.1')).status).toBe(429);
      // admin: con el token correcto da el resumen (sin contenido)
      const adm = await fetch(`${base}/api/admin/uso`, { headers: { 'x-admin-token': 'token-de-prueba-123' } });
      expect(adm.status).toBe(200);
      expect(await adm.json()).toHaveProperty('limiteDiario');
      expect((await fetch(`${base}/api/admin/uso`, { headers: { 'x-admin-token': 'otro-token-xxxxxx' } })).status).toBe(404);
    } finally {
      srv.kill();
    }
    // otro servidor (sin bloqueo previo) para el ritmo
    const srv2 = await startServer(port, { APP_PIN: '7777', RATE_CHAT_MIN: '2' });
    try {
      const base = `http://localhost:${port}`;
      const login = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: '7777' }) });
      const cookie = login.headers.get('set-cookie')!.split(';')[0];
      const chat = () => fetch(`${base}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ mensaje: '' }) });
      expect((await chat()).status).toBe(400); // mensaje vacío: no llega a Claude
      expect((await chat()).status).toBe(400);
      const third = await chat();
      expect(third.status).toBe(429);
      expect((await third.json()).code).toBe('ritmo');
      const uso = await (await fetch(`${base}/api/uso`, { headers: { cookie } })).json();
      expect(uso).toMatchObject({ usd: 0, limite: 1, restante: 1 });
      // cerrar sesión la borra del servidor
      await fetch(`${base}/api/logout`, { method: 'POST', headers: { cookie } });
      expect((await fetch(`${base}/api/uso`, { headers: { cookie } })).status).toBe(401);
    } finally {
      srv2.kill();
    }
  });

  test('bienvenida con ideas tocables (y una idea llega a Claude)', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page, '/ente?bienvenida');
    const card = page.locator('.ente-bienvenida');
    await expect(card).toBeVisible();
    await expect(card.locator('.idea')).toHaveCount(6);
    await expect(card).toContainText('inteligencia artificial');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SHOTS}/h13-bienvenida.png` });
    await card.locator('.idea', { hasText: 'dragón' }).click();
    await expect(card).toBeHidden();
    await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 40_000 }).toBeGreaterThan(0);
    const r = await ente(page, (e) => e.replies[0]);
    expect(r.user).toBe('Transfórmate en un dragón');
    expect(r.tools.map((t) => t.name)).toContain('transformarse');
    // no vuelve a salir al recargar
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
    await page.waitForTimeout(300);
    await expect(card).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('ajustes: voz, sonidos, uso de hoy, borrar conversación, privacidad y salir', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await abreBandeja(page);
    await page.locator('#ajustes').click();
    const sheet = page.locator('.ente-ajustes');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('.uso')).toContainText('% ·');
    await page.waitForTimeout(400); // fin de la animación de entrada
    await page.screenshot({ path: `${SHOTS}/h13-ajustes.png` });
    // sonidos fuera (la voz sigue)
    await sheet.locator('label', { hasText: 'Sonidos' }).locator('input').uncheck();
    expect(await ente(page, (e) => e.sfxCtl.muted)).toBe(true);
    expect(await page.evaluate(() => localStorage.getItem('ente-sonidos-off'))).toBe('1');
    // voz fuera = el botón de la bandeja lo dice
    await sheet.locator('label', { hasText: 'Voz' }).locator('input').uncheck();
    await expect(page.locator('#silencio')).toHaveText('Sin voz');
    await expect(page.locator('#silencio')).toHaveAttribute('aria-pressed', 'true');
    await expect(sheet.locator('a', { hasText: 'Privacidad' })).toHaveAttribute('href', '/privacidad');
    // borrar: limpia lista y foco
    await ente(page, (e) => {
      e.panelCtl.showList(['uno', 'dos']);
      e.timerCtl.start(5, 'prueba');
    });
    await sheet.locator('button', { hasText: 'Borrar la conversación' }).click();
    await expect(sheet).toBeHidden();
    expect(await ente(page, (e) => [e.panel.kind, e.timer.running])).toEqual(['', false]);
    await expect(page.locator('#subtitulo')).toContainText('olvidado');
    // salir: vuelve a pedir el PIN
    await abreBandeja(page);
    await page.locator('#ajustes').click();
    await sheet.locator('button', { hasText: 'Cerrar sesión' }).click();
    await expect(page.locator('#pin-input')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('el foco y la lista sobreviven a una recarga; si el foco acabó fuera, avisa', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await ente(page, (e) => e.timerCtl.start(10, 'informe', 'pedir ayuda'));
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect.poll(() => ente(page, (e) => e.timer.running)).toBe(true);
    const t = await ente(page, (e) => e.timer);
    expect(t.info?.etiqueta).toBe('informe');
    expect(t.info?.plan).toBe('pedir ayuda');
    expect(t.remainingMs).toBeGreaterThan(9 * 60_000);
    await expect.poll(() => ente(page, (e) => e.shape)).toBe('reloj');
    await expect(page.locator('#ente-reloj .p')).toContainText('pedir ayuda');

    // lista con un punto tachado (sin foco)
    await ente(page, (e) => {
      e.timerCtl.cancel();
      e.panelCtl.showList(['agua', 'pan', 'café'], 'compra');
      e.panelCtl.toggle(1);
    });
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect.poll(() => ente(page, (e) => e.panel.items)).toEqual(['agua', 'pan', 'café']);
    expect(await ente(page, (e) => [...e.panelCtl.done])).toEqual([1]);
    await expect(page.locator('#ente-panel li.hecho')).toHaveCount(1);

    // foco que terminó con la app cerrada: aviso automático a Claude
    await page.evaluate(() =>
      localStorage.setItem('ente-foco', JSON.stringify({ endAt: Date.now() - 4 * 60_000, total: 60_000, info: { minutos: 1, etiqueta: 'correo' } })),
    );
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 40_000 }).toBeGreaterThan(0);
    const aviso = await ente(page, (e) => e.replies[0].user);
    expect(aviso).toMatch(/terminó hace 4 min/);
    expect(await page.evaluate(() => localStorage.getItem('ente-foco'))).toBeNull();
    expect(errors).toEqual([]);
  });

  test('sesión caducada: vuelve a pedir el PIN y repite la petición; sin conexión, aviso', async ({ page, context }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    // el servidor olvida la sesión (como tras un reinicio)
    await page.evaluate(() => fetch('/api/logout', { method: 'POST' }));
    await abreBandeja(page);
    await page.locator('#ajustes').click();
    await expect(page.locator('#pin-input')).toBeVisible();
    await page.locator('#pin-input').fill(TEST_PIN);
    await page.locator('#pin-btn').click();
    await expect(page.locator('#pin-screen')).toBeHidden();
    // la petición pendiente (el uso de hoy) se ha repetido y ha llegado
    await expect(page.locator('.ente-ajustes .uso')).toContainText('% ·');
    await page.locator('.ente-ajustes .accion.cerrar').click();

    await context.setOffline(true);
    await expect(page.locator('.ente-offline')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/h13-sin-conexion.png` });
    await context.setOffline(false);
    await expect(page.locator('.ente-offline')).toBeHidden();
    // los 401 de la sesión caducada son esperados
    expect(errors.filter((e) => !/401/.test(e))).toEqual([]);
  });

  test('foto automática: solo se envía con un toque; si no, se descarta', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 48;
      const g = c.getContext('2d')!;
      g.fillStyle = '#c33';
      g.fillRect(0, 0, 64, 48);
      const data = c.toDataURL('image/jpeg');
      (window as unknown as { __foto: unknown }).__foto = 'pendiente';
      void window.__ente.photoCtl.confirm({ data, w: 1, h: 1 }, '¿qué es esto?').then((r) => ((window as unknown as { __foto: unknown }).__foto = r ? 'enviada' : 'cancelada'));
    });
    await expect(page.locator('#ente-camara')).toBeVisible();
    await expect(page.locator('#ente-camara .pista')).toContainText('toca');
    await page.waitForTimeout(2000); // antes se enviaba sola a los 1,2 s
    expect(await page.evaluate(() => (window as unknown as { __foto: unknown }).__foto)).toBe('pendiente');
    await page.screenshot({ path: `${SHOTS}/h13-foto-confirmar.png` });
    await page.locator('#ente-camara .disparar').click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __foto: unknown }).__foto)).toBe('enviada');
    await expect(page.locator('#ente-camara')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('interrumpir con una frase: el ente atiende al usuario y recuerda lo interrumpido', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    // un aviso automático largo en marcha…
    await ente(page, (e) => void e.talkCtl.send('Cuéntame un cuento largo de un dragón, con muchos detalles.', { hidden: true }));
    await expect.poll(() => ente(page, (e) => e.busy)).toBe(true);
    await page.waitForTimeout(1500);
    // …y el usuario habla: se corta y se atiende su frase (antes se tiraba)
    await abreBandeja(page);
    await page.locator('#texto').fill('Para. ¿De qué te estaba hablando? Responde en una frase.');
    await ente(page, (e) => void e.talkCtl.send('Para. ¿De qué te estaba hablando? Responde en una frase.'));
    await expect.poll(() => ente(page, (e) => e.replies.filter((r) => r.user.startsWith('Para.')).length), { timeout: 40_000 }).toBe(1);
    const r = await ente(page, (e) => e.replies.find((x) => x.user.startsWith('Para.'))!);
    expect(r.error).toBeUndefined();
    expect(r.text.toLowerCase()).toMatch(/drag[oó]n|cuento/);
    expect(errors).toEqual([]);
  });
});
