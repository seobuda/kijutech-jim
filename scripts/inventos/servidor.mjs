// Servidor de pruebas del taller: lo arranca el banco. Carga la configuración igual que server/index.js, no tiene
// cuentas ni base de datos, y solo atiende a este PC. La clave de Claude no sale de aquí.
import 'dotenv/config';
import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { construye, TALLER } from '../../server/taller.js';

const client = new Anthropic({ maxRetries: 4 });
const app = express();
app.use(express.json({ limit: '1mb' }));
app.get('/salud', (req, res) => res.json({ ok: true, porDefecto: { model: TALLER.model, effort: TALLER.effort } }));

const cierre = (res) => {
  const c = new AbortController();
  res.on('close', () => !res.writableEnded && c.abort());
  return c.signal;
};
/** Monta (o cambia) un invento. Devuelve además el uso, las fases con su momento y lo que falló en cada intento. */
app.post('/monta', async (req, res) => {
  const { peticion, datos, actual, model, effort } = req.body;
  const t0 = Date.now();
  const [uso, fases, intentos] = [[], [], []];
  try {
    const r = await construye({ peticion, datos, actual }, {
      client, signal: cierre(res), model, effort,
      onUso: (u, modelo) => uso.push({ modelo, ...u }),
      onFase: (f) => fases.push({ ...f, ms: Date.now() - t0 }),
      onIntento: ({ errores, ms, spec }) => intentos.push({ errores, ms, ...(errores.length && { spec }) }),
    });
    res.json({ ...r, ms: Date.now() - t0, uso, fases, vueltas: intentos });
  } catch (err) {
    res.json({ ok: false, averia: `${err?.status ?? ''} ${err?.message ?? err}`, uso, fases, vueltas: intentos });
  }
});
/** Una llamada suelta, para el juez. */
app.post('/juez', async (req, res) => {
  const { system, messages, model = 'claude-haiku-5-5', effort = 'low' } = req.body;
  try {
    const m = await client.messages.stream({ model, max_tokens: 6000, thinking: { type: 'adaptive' }, output_config: { effort }, system, messages, cache_control: { type: 'ephemeral' } }, { signal: cierre(res) }).finalMessage();
    res.json({ content: m.content, uso: { modelo: model, ...m.usage } });
  } catch (err) {
    res.status(502).json({ error: `${err?.status ?? ''} ${err?.message ?? err}` });
  }
});
app.listen(Number(process.env.PORT) || 3231, '127.0.0.1', () => console.log('listo'));
