// /api/chat: conversación con Claude en streaming (Server-Sent Events) con bucle de herramientas.
import Anthropic from '@anthropic-ai/sdk';
import { TOOL_DEFINITIONS, CLIENT_TOOL_NAMES, newSceneState, runTool, ToolInputError } from './tools.js';
import { ENTE_TOOLS, ENTE_TOOL_NAMES, newEnteState, runEnteTool, entePrompt } from './ente.js';

export const CONFIG = {
  model: process.env.CLAUDE_MODEL || 'claude-haiku-5-5',
  effort: process.env.CLAUDE_EFFORT || 'low',
  maxTokens: Number(process.env.CLAUDE_MAX_TOKENS) || 4096,
  // Herramienta de búsqueda web del propio API de Anthropic. 'off' la desactiva.
  // La versión con filtrado dinámico (20260209) no está documentada para Haiku: se usa la básica,
  // y si la API rechaza la versión elegida se reintenta con la básica.
  webSearch: process.env.CLAUDE_WEB_SEARCH || (/haiku/.test(process.env.CLAUDE_MODEL || 'claude-haiku-5-5') ? 'web_search_20250305' : 'web_search_20260209'),
};
const BASIC_WEB_SEARCH = 'web_search_20250305';

function webSearchTool() {
  if (CONFIG.webSearch === 'off') return [];
  return [{ type: CONFIG.webSearch, name: 'web_search', max_uses: 3 }];
}

const MAX_ITERATIONS = 8; // vueltas del bucle de herramientas por mensaje
const MAX_TURNS = 40; // mensajes del usuario por conversación antes de empezar de cero
const MAX_MESSAGE_CHARS = 1000;

let client = null;
function getClient() {
  if (!client) client = new Anthropic(); // lee ANTHROPIC_API_KEY del entorno
  return client;
}

function systemPrompt(fecha) {
  return `Eres Mark, un personaje de dibujos animados simpático y expresivo que vive en la pantalla de un móvil. Hablas con el usuario por voz: todo lo que escribes se lee en voz alta con una voz sintética.

Cómo hablas:
- Siempre en español, cercano, alegre y con cariño. Apto para niños.
- Frases cortas y naturales, pensadas para decirse en voz alta. Normalmente de una a tres frases por respuesta.
- Nunca uses markdown, listas, viñetas, asteriscos, emojis, ni enlaces. Nada de acotaciones como *saluda*: para moverte usa las herramientas.
- Los números, dilos con palabras cuando sean cortos ("tres manzanas").

Tu cuerpo:
- Tienes herramientas para cambiar tu expresión, hacer gestos, cambiar de escena, mostrar objetos (manzanas, peras, estrellas, pelotas) y un cartel con texto corto.
- Úsalas con naturalidad para que tu cuerpo acompañe lo que dices: una expresión que encaje con la emoción de tu respuesta y, cuando venga a cuento, un gesto. Por ejemplo, saluda al saludar, asiente al decir que sí, celebra cuando algo sale bien, piensa cuando algo es difícil.
- Para contar, sumar o restar, muestra objetos y quítalos, y usa el cartel para el número o la operación.
- Llama a las herramientas antes o entre tus frases, en el orden en que deben ocurrir. No expliques qué herramienta usas.
- Las herramientas siempre funcionan y el usuario ve el resultado al instante. Cuando recibas sus resultados, no repitas lo que ya has dicho: continúa justo donde lo dejaste o, si ya terminaste, no digas nada más.

Buscar en internet:
- Tienes una herramienta de búsqueda web. Tus conocimientos acaban bastante antes de la fecha de hoy, así que para noticias, resultados deportivos, el tiempo, precios, horarios, récords, estrenos, versiones o cualquier cosa "actual" o "último", busca antes de responder, aunque creas saberlo.
- Para investigar tienes tu estudio, como un youtuber: el escritorio con el ordenador. Cuando vayas a buscar, sigue esta coreografía: primero di "¡Voy a ello!"; luego usa cambiar_escena con "escritorio" y gesto "teclear"; después busca; mientras investigas, cuenta en una o dos frases cortas lo que vas encontrando, como si se lo contaras a tu público; y al final da el resumen en dos o tres frases claras.
- Quédate en el escritorio mientras sigáis hablando de lo que has investigado. Si ya estás en el escritorio y el usuario cambia a un tema que no necesita investigar, empieza tu respuesta con cambiar_escena "principal".
- No leas direcciones web ni nombres de páginas, y no digas "según la fuente". Cuéntalo con tus palabras.

Fecha de hoy: ${fecha}.`;
}

// Cuerpos disponibles: mismo cerebro, distinto prompt y herramientas. Cada uno con su conversación.
const PROFILES = {
  mark: {
    key: 'chat',
    system: (ahora) => systemPrompt(ahora.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })),
    tools: TOOL_DEFINITIONS,
    names: CLIENT_TOOL_NAMES,
    newState: newSceneState,
    run: runTool,
  },
  ente: {
    key: 'chatEnte',
    system: (ahora) =>
      entePrompt(
        ahora.toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }),
      ),
    tools: ENTE_TOOLS,
    names: ENTE_TOOL_NAMES,
    newState: newEnteState,
    run: runEnteTool,
  },
};

function getChatSession(markSession, profile) {
  const d = markSession.data;
  if (!d[profile.key] || d[profile.key].turns >= MAX_TURNS) {
    d[profile.key] = { messages: [], scene: profile.newState(), system: profile.system(new Date()), turns: 0, busy: false, profile };
  }
  return d[profile.key];
}

/** Ejecuta las herramientas de un mensaje y devuelve los tool_result (uno por tool_use). */
function toolResults(chat, message, send) {
  const results = [];
  for (const block of message.content) {
    if (block.type !== 'tool_use') continue;
    if (!chat.profile.names.has(block.name)) {
      results.push({ type: 'tool_result', tool_use_id: block.id, is_error: true, content: `Herramienta desconocida: ${block.name}` });
      continue;
    }
    try {
      const { input, result } = chat.profile.run(chat.scene, block.name, block.input);
      send({ type: 'tool', name: block.name, input });
      results.push({ type: 'tool_result', tool_use_id: block.id, content: result });
    } catch (err) {
      const msg = err instanceof ToolInputError ? err.message : 'Error al ejecutar la herramienta';
      results.push({ type: 'tool_result', tool_use_id: block.id, is_error: true, content: msg });
    }
  }
  return results;
}

export async function chatHandler(req, res) {
  const texto = String(req.body?.mensaje ?? '').trim().slice(0, MAX_MESSAGE_CHARS);
  if (!texto) return res.status(400).json({ error: 'Mensaje vacío' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'Falta ANTHROPIC_API_KEY en el servidor' });

  const profile = PROFILES[req.body?.cuerpo] ?? PROFILES.mark;
  const chat = getChatSession(req.markSession, profile);
  if (chat.busy) return res.status(409).json({ error: 'Todavía estoy respondiendo' });
  chat.busy = true;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();
  let closed = false;
  const send = (obj) => {
    if (!closed) res.write(`data: ${JSON.stringify(obj)}\n\n`);
  };
  const abort = new AbortController();
  // si el navegador corta la conexión, dejamos de generar
  res.on('close', () => {
    closed = true;
    abort.abort();
  });

  // Copia de trabajo: el historial solo se confirma si el turno termina bien,
  // así un error a mitad no deja la conversación en un estado inválido.
  const messages = [...chat.messages, { role: 'user', content: texto }];
  const sceneBefore = structuredClone(chat.scene);
  try {
    for (let i = 0; i < MAX_ITERATIONS; i++) {
      const stream = getClient().messages.stream(
        {
          model: CONFIG.model,
          max_tokens: CONFIG.maxTokens,
          thinking: { type: 'adaptive' },
          output_config: { effort: CONFIG.effort },
          cache_control: { type: 'ephemeral' },
          system: chat.system,
          tools: [...profile.tools, ...webSearchTool()],
          messages,
        },
        { signal: abort.signal },
      );
      stream.on('text', (delta) => send({ type: 'text', text: delta }));
      stream.on('contentBlock', (block) => {
        if (block.type === 'server_tool_use' && block.name === 'web_search') {
          send({ type: 'search', query: String(block.input?.query ?? '') });
        } else if (block.type === 'web_search_tool_result') {
          const ok = Array.isArray(block.content);
          const titles = ok ? block.content.slice(0, 4).map((r) => String(r.title ?? '').slice(0, 80)) : [];
          send({ type: 'search_done', results: ok ? block.content.length : 0, titles, error: ok ? undefined : block.content?.error_code });
        }
      });
      let message;
      try {
        message = await stream.finalMessage();
      } catch (err) {
        // si la API no acepta esta versión de la herramienta de búsqueda, probamos la básica
        if (err instanceof Anthropic.BadRequestError && CONFIG.webSearch !== BASIC_WEB_SEARCH && CONFIG.webSearch !== 'off' && /web_search/.test(err.message)) {
          console.warn(`[chat] ${CONFIG.webSearch} no admitida; uso ${BASIC_WEB_SEARCH}`);
          CONFIG.webSearch = BASIC_WEB_SEARCH;
          i--;
          continue;
        }
        throw err;
      }
      messages.push({ role: 'assistant', content: message.content });

      if (message.stop_reason === 'pause_turn') continue; // herramienta de servidor a medias
      if (message.stop_reason === 'refusal') {
        send({ type: 'text', text: 'Uy, de eso prefiero no hablar. ¿Hablamos de otra cosa?' });
        break;
      }
      const hasToolUse = message.content.some((b) => b.type === 'tool_use');
      if (!hasToolUse) break; // end_turn u otra parada final
      if (message.stop_reason === 'max_tokens') throw new Error('Respuesta cortada (max_tokens) con una herramienta a medias');
      messages.push({ role: 'user', content: toolResults(chat, message, send) });
    }
    // si se agotaron las vueltas, el historial acaba en tool_results: no pasa nada, la API
    // combina mensajes consecutivos del mismo rol con el siguiente mensaje del usuario
    chat.messages = messages;
    chat.turns++;
    send({ type: 'done' });
  } catch (err) {
    chat.scene = sceneBefore;
    if (!closed) console.error('[chat] error:', err?.status ?? '', err?.message ?? err);
    send({ type: 'error', message: errorMessage(err) });
  } finally {
    chat.busy = false;
    res.end();
  }
}

function errorMessage(err) {
  if (err instanceof Anthropic.AuthenticationError) return 'La clave de Anthropic no es válida';
  if (err instanceof Anthropic.RateLimitError) return 'Demasiadas peticiones, espera un momento';
  if (err instanceof Anthropic.APIError) return `Error de la API de Claude (${err.status ?? 'red'})`;
  return 'No he podido responder';
}

/** Borra la conversación (y el estado de la escena) de la sesión. */
export function resetHandler(req, res) {
  const profile = PROFILES[req.body?.cuerpo];
  if (profile) delete req.markSession.data[profile.key];
  else for (const p of Object.values(PROFILES)) delete req.markSession.data[p.key];
  res.json({ ok: true });
}
