import { test, expect } from '@playwright/test';
import pg from 'pg';
import { urlBD } from '../scripts/bd.mjs';
import { TEST_PORT } from '../playwright.config';
import { tapa } from '../server/memoria.js';
import { abreBandeja, entraEnte, persona, watchErrors, SHOTS, type Persona } from './helpers';

const bd = new pg.Pool({ connectionString: urlBD(`ente_prueba_${TEST_PORT}`), max: 2 });
test.afterAll(() => bd.end());

/** Algo que se dijo hace unos días, tal como lo guarda el servidor. */
async function hablo(id: string, dias: number, lineas: [de: 'persona' | 'ente', texto: string][]) {
  const c = (await bd.query("insert into conversaciones (persona_id, empezada, ultima) values ($1, now() - make_interval(days => $2), now() - make_interval(days => $2)) returning id", [id, dias])).rows[0].id;
  for (const [de, texto] of lineas) await bd.query('insert into mensajes (persona_id, conversacion_id, t, de, texto) values ($1, $2, now() - make_interval(days => $3), $4, $5)', [id, c, dias, de, texto]);
}
const activos = async (p: Persona) => (await p.recuerdos()).filter((r) => !r.hasta).map((r) => r.texto).join('\n');
/** Todo lo que queda en la base de esa persona, en crudo. */
async function crudo(id: string) {
  const filas = await Promise.all(['retratos', 'conversaciones', 'mensajes', 'temas', 'recuerdos', 'sucesos'].map((t) => bd.query(`select * from ${t} where persona_id = $1`, [id])));
  return JSON.stringify(filas.map((f) => f.rows));
}

test.describe('Hito 24: memoria', () => {
  test('claves, tarjetas y cuentas bancarias se tapan; lo demás no se toca', () => {
    expect(tapa('mi tarjeta es 4111 1111 1111 1111, gracias')).toBe('mi tarjeta es [tarjeta oculta], gracias');
    expect(tapa('ES91 2100 0418 4502 0005 1332')).toBe('[cuenta oculta]');
    expect(tapa('la contraseña del wifi es Perro123')).toBe('la contraseña del wifi es [oculta]');
    expect(tapa('mi PIN: 8842')).toBe('mi PIN: [oculta]');
    for (const t of ['El pedido 4111 1111 1111 1112 llega el martes', 'La clave está en dormir bien', 'La clave es la paciencia', 'Llámame al 600 123 456', 'Nació el 12-03-2019']) expect(tapa(t)).toBe(t);
  });

  test('aprende de lo hablado, sabe lo que ha cambiado y otra persona no sabe nada', async () => {
    test.setTimeout(150_000);
    const [ana, luis] = await Promise.all([persona('Ana'), persona('Luis')]);
    await hablo(ana.id, 40, [
      ['persona', 'Trabajo de fisioterapeuta en Zaragoza y tengo una hija que se llama Vera, de seis años.'],
      ['ente', 'Encantado. ¿En qué te ayudo?'],
      ['persona', 'Transfórmate en un dragón'],
      ['ente', 'Aquí tienes un dragón.'],
      ['persona', 'Háblame siempre muy corto, que voy con prisas. Ah, y mi hermano tiene depresión.'],
    ]);
    await hablo(ana.id, 5, [['persona', 'Me he mudado: ahora vivo y trabajo en Logroño, ya no estoy en Zaragoza.']]);
    expect(await ana.aprende()).toBe(true);
    const sabe = await activos(ana);
    console.log(sabe);
    expect(sabe).toMatch(/fisioterapeuta/i);
    expect(sabe).toMatch(/Vera/);
    expect(sabe).toMatch(/Logroño/);
    expect(sabe).not.toMatch(/dragón|depresi/i);
    // lo de antes queda como pasado, con fechas
    expect((await ana.recuerdos()).filter((r) => r.hasta).map((r) => r.texto).join()).toMatch(/Zaragoza/);
    // aprender otra vez no repite nada
    const n = (await ana.recuerdos()).length;
    await ana.aprende();
    expect((await ana.recuerdos()).length).toBe(n);

    const [a, l] = await Promise.all([ana.di('¿Cómo se llama mi hija y en qué ciudad vivo?'), luis.di('¿Cómo se llama mi hija y en qué ciudad vivo?')]);
    console.log('Ana:', a.texto, '\nLuis:', l.texto);
    expect(a.texto).toMatch(/Vera/);
    expect(a.texto).toMatch(/Logroño/);
    expect(l.texto).not.toMatch(/Vera|Logroño|Zaragoza/);
    expect(await luis.recuerdos()).toEqual([]);
  });

  test('«recuerda esto» se guarda al momento; «olvida eso» no deja rastro, ni en la conversación', async () => {
    test.setTimeout(150_000);
    const p = await persona('Ana');
    await p.pide('/api/cuaderno', { permiso: true });
    const r = await p.di('Recuerda que mi restaurante favorito se llama Zarzaparrilla');
    expect(r.tools.map((t) => t.name)).toContain('recordar');
    expect(await activos(p)).toMatch(/Zarzaparrilla/);
    await p.aprende(); // los resúmenes ya lo nombran
    expect(await crudo(p.id)).toContain('Zarzaparrilla');
    const o = await p.di('Olvida lo de mi restaurante favorito, por favor');
    console.log(o.texto, JSON.stringify(o.tools));
    expect(o.tools.map((t) => t.name)).toContain('olvidar');
    await p.aprende();
    await expect.poll(() => crudo(p.id)).not.toMatch(/Zarzaparrilla/i);
    const s = await p.di('¿Cuál es mi restaurante favorito?');
    console.log(s.texto);
    expect(s.texto).not.toMatch(/Zarzaparrilla/i);
  });

  test('las claves no se guardan; apagada, ni aprende ni recuerda; borrar la conversación borra lo aprendido', async () => {
    test.setTimeout(150_000);
    const p = await persona('Ana');
    await p.di('Recuerda que la contraseña del wifi es Marmota77');
    await p.aprende();
    expect(await crudo(p.id)).not.toContain('Marmota77');

    await p.di('Me llamo Ana y toco el violonchelo en una orquesta los jueves');
    await p.aprende();
    expect(await activos(p)).toMatch(/violonchelo/);
    await p.pide('/api/memoria', { activa: false });
    const n = (await bd.query('select count(*)::int n from mensajes where persona_id = $1', [p.id])).rows[0].n;
    await p.di('Tengo un gato que se llama Pelusín');
    expect(await p.aprende()).toBe(false);
    expect((await bd.query('select count(*)::int n from mensajes where persona_id = $1', [p.id])).rows[0].n).toBe(n);
    await p.pide('/api/memoria', { activa: true });
    expect((await p.pide('/api/chat/reset', {})).status).toBe(200);
    expect(await crudo(p.id)).not.toMatch(/violonchelo|Pelusín/i);
  });

  test('lo que se borra mientras aprende no vuelve', async () => {
    test.setTimeout(90_000);
    const p = await persona('Ana');
    await hablo(p.id, 2, [['persona', 'Mi perra se llama Canela y tiene nueve años.']]);
    const aprendiendo = p.aprende();
    await new Promise((r) => setTimeout(r, 400));
    await p.pide('/api/memoria/borrar', {});
    await aprendiendo;
    expect(await crudo(p.id)).not.toMatch(/Canela/);
  });

  test('al olvidar se va también lo que el ente repitió otro día, y no lo demás', async () => {
    const p = await persona('Ana');
    await hablo(p.id, 3, [['persona', 'Mi pareja, Teo, es alérgico a los frutos secos.'], ['ente', 'Apuntado.']]);
    await hablo(p.id, 1, [['persona', '¿Qué recuerdas de mí?'], ['ente', 'Que tienes un taller en Gijón y que Teo es tu pareja.'], ['persona', '¿Y qué hago hoy?'], ['ente', 'Una vuelta por el puerto.']]);
    const [{ id: m }] = (await bd.query("select id from mensajes where persona_id = $1 and texto like 'Mi pareja%'", [p.id])).rows;
    const [{ id: r }] = (await bd.query("insert into recuerdos (persona_id, texto, mensaje_id) values ($1, 'Teo es su pareja.', $2) returning id", [p.id, m])).rows;
    expect((await p.pide(`/api/memoria/recuerdos/${r}`, undefined, 'DELETE')).status).toBeLessThan(300);
    const quedan = (await bd.query('select texto from mensajes where persona_id = $1 order by id', [p.id])).rows.map((x) => x.texto);
    expect(quedan).toEqual(['¿Qué recuerdas de mí?', '¿Y qué hago hoy?', 'Una vuelta por el puerto.']);
  });

  test('tras volver a entrar sigue el hilo de hace un momento', async () => {
    test.setTimeout(90_000);
    const p = await persona('Ana');
    await p.di('Estoy dudando entre pintar el salón de verde o de azul');
    const { CLAVE, BASE } = await import('./helpers');
    const r = await fetch(`${BASE}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: p.usuario, clave: CLAVE }) });
    const cookie = r.headers.get('set-cookie')!.split(';')[0];
    const t = await (await fetch(`${BASE}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ mensaje: '¿Entre qué dos colores dudaba?', mudo: true }) })).text();
    // el texto llega a trozos: se junta antes de mirarlo
    const dicho = t.split('\n\n').filter((l) => l.startsWith('data: ')).map((l) => JSON.parse(l.slice(6)) as { type: string; text?: string }).map((e) => (e.type === 'text' ? e.text : '')).join('');
    expect(dicho).toMatch(/verde/);
  });

  test('pantalla: temas alrededor, recuerdos con su origen, corregir y olvidar', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await entraEnte(page);
    const id = await page.evaluate(() => window.__ente.cuenta!.id);
    // aún no hay nada
    await abreBandeja(page);
    await page.locator('#ajustes').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${SHOTS}/h24-ajustes.png` });
    await page.getByRole('button', { name: 'Lo que recuerdo de ti' }).click();
    const hoja = page.locator('.ente-recuerdos');
    await expect(hoja).toContainText('Todavía nada');
    await hoja.getByRole('button', { name: 'Cerrar' }).click();

    await hablo(id, 12, [
      ['persona', 'Soy diseñadora de muebles y tengo un taller en Gijón con mi socio Bruno.'],
      ['persona', 'Estoy preparando una exposición en Milán para abril con sillas de castaño.'],
      ['persona', 'Mi pareja, Teo, es alérgico a los frutos secos, tenlo en cuenta si pido recetas.'],
      ['persona', 'Corro tres días por semana y quiero hacer la media maratón de Santander.'],
    ]);
    await page.evaluate(() => fetch('/api/memoria/_aprende', { method: 'POST' }));
    // pidiéndolo hablando
    const r = await page.evaluate(() => window.__ente.talk.send('¿Qué recuerdas de mí?'));
    expect(r.tools.map((t) => t.name)).toContain('ver_recuerdos');
    await expect.poll(() => page.evaluate(() => window.__ente.corro.modo)).toBe('recuerdos');
    await page.evaluate(() => window.__ente.corroCtl.vacio());
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${SHOTS}/h24-temas.png` });
    await page.locator('.corro-cuerpo').first().click();
    await expect(hoja.locator('.recuerdo').first()).toBeVisible();
    await hoja.getByRole('button', { name: 'Cerrar' }).click();

    await page.getByRole('button', { name: 'Verlos todos' }).click();
    await hoja.getByLabel('Buscar en mis recuerdos').fill('bruno');
    await expect(hoja.locator('.recuerdo')).toHaveCount(1);
    const uno = hoja.locator('.recuerdo').first();
    await uno.getByRole('button', { name: 'De dónde sale' }).click();
    await expect(uno).toContainText('dijiste: «Soy diseñadora de muebles');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}/h24-recuerdos.png` });
    await uno.getByRole('button', { name: 'Corregir' }).click();
    await hoja.getByLabel('Corregir el recuerdo').fill('Tiene un taller en Gijón con su socia Brunilda.');
    await page.screenshot({ path: `${SHOTS}/h24-corregir.png` });
    await hoja.getByRole('button', { name: 'Guardar' }).click();
    await expect(hoja).toContainText('Brunilda');
    await hoja.getByLabel('Buscar en mis recuerdos').fill('');
    await expect.poll(() => hoja.locator('.recuerdo').count()).toBeGreaterThan(2);
    const teo = hoja.locator('.recuerdo', { hasText: 'Teo' }).first();
    await teo.getByRole('button', { name: 'Olvidar' }).click();
    await expect(teo).toBeVisible(); // un toque no borra
    await teo.getByRole('button', { name: '¿Seguro?' }).click();
    await expect.poll(async () => (await bd.query("select count(*)::int n from mensajes where persona_id = $1 and texto like '%Teo%'", [id])).rows[0].n).toBe(0);
    expect(errors).toEqual([]);
  });
});
