// Los inventos de cada persona: las herramientas que el ente monta al momento (docs/inventos/contrato.md).
// Aquí se guardan, se manejan por voz y se le cuentan a Claude. Montarlas es cosa de taller.js, y
// hacerlas funcionar, del motor (shared/inventos), que es el mismo que usa el móvil.
import Anthropic from '@anthropic-ai/sdk';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { recordClaude } from './usage.js';

const enPruebas = () => process.env.FICHAS_LOCAL_OK === '1';

let _taller;
/** El taller de verdad; en las pruebas se puede poner un doble (TALLER_DOBLE) para no gastar. */
const taller = () => (_taller ??= import(enPruebas() && process.env.TALLER_DOBLE ? pathToFileURL(path.resolve(process.env.TALLER_DOBLE)).href : './taller.js'));

/** POST /api/inventos/_taller { peticion, datos?, actual? }: monta y lo devuelve, sin guardarlo. Solo en las pruebas. */
export async function tallerYa(req, res) {
  if (!enPruebas()) return res.status(404).json({ error: 'No encontrado' });
  const { peticion, datos = '', actual = null } = req.body ?? {};
  if (typeof peticion !== 'string' || !peticion.trim()) return res.status(400).json({ error: 'Falta la petición' });
  const corta = new AbortController();
  res.on('close', () => corta.abort());
  const fases = [];
  const uso = [];
  const { construye } = await taller();
  const r = await construye({ peticion, datos, actual }, {
    client: new Anthropic({ maxRetries: 3 }),
    signal: corta.signal,
    onFase: (f) => fases.push(f),
    onUso: (u, modelo) => {
      recordClaude(req.persona, u, modelo);
      uso.push({ modelo, ...u });
    },
  });
  if (!res.writableEnded) res.json({ ...r, fases, uso });
}
